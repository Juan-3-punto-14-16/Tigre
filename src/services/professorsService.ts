import { getStudentEnrollments } from '../data/mockData';
import type { Professor, Review } from '../types';
import {
  CURRENT_CYCLE,
  PROFESSOR_COLUMNS,
  type ProfessorDbRow,
  addValueToSetMap,
  compareCyclesDesc,
  firstRelation,
  getOrCreateMapEntry,
  getSupabaseClient,
  toProfessor,
  unwrapSupabaseData,
} from './supabaseHelpers';

export { CURRENT_CYCLE };

interface SubjectRow {
  id: string;
  code: string;
  name: string;
  credits: number;
  department: string;
  semester_suggested: number | null;
}

interface SectionRow {
  id: string;
  professor_id: string;
  subject_id: string;
  cycle: string;
}

interface ReviewRow {
  id: string;
  professor_id: string;
  student_id: string;
  subject_code: string;
  rating: number;
  difficulty: number;
  comment: string;
  would_take_again: boolean;
  created_at: string;
}

interface StudentEnrollmentSubjectJoin {
  id: string;
  code: string;
}

interface StudentEnrollmentSectionJoin {
  id: string;
  professor_id: string;
  subject_id: string;
  cycle: string;
  subjects?: StudentEnrollmentSubjectJoin | StudentEnrollmentSubjectJoin[] | null;
}

interface StudentEnrollmentRow {
  id: string;
  section_id: string;
  status: string;
  sections: StudentEnrollmentSectionJoin | StudentEnrollmentSectionJoin[] | null;
}

interface StudentGradeRow {
  enrollment_id: string;
  passed: boolean | null;
  score: number | string | null;
}

interface StudentSubjectRecord {
  cycle: string;
  status: Exclude<StudentSubjectStatus, 'none'>;
}

interface StudentEnrollmentMaps {
  byProfAndId: Map<string, Map<string, StudentSubjectRecord>>;
  byProfAndCode: Map<string, Map<string, StudentSubjectRecord>>;
  cyclesByProfAndId: Map<string, Map<string, Set<string>>>;
  cyclesByProfAndCode: Map<string, Map<string, Set<string>>>;
  cyclesByProfessor: Map<string, Set<string>>;
}

export type StudentSubjectStatus = 'none' | 'in_progress' | 'completed';

export interface ProfessorSubjectInfo {
  code: string;
  name?: string;
  cycles: string[];
  inCurrentCycle: boolean;
  inPastCycle: boolean;
  takenByStudent: boolean;
  studentStatus: StudentSubjectStatus;
  studentCycle?: string;
  studentCycles: string[];
}

export interface ProfessorDirectoryItem {
  professor: Professor;
  subjects: ProfessorSubjectInfo[];
  reviews: Review[];
  teachesCurrentCycle: boolean;
  taughtPastCycle: boolean;
  pastCycles: string[];
  isStudentProfessor: boolean;
  studentCycles: string[];
}

export interface CreateProfessorReviewInput {
  professorId: string;
  studentId: string;
  subjectCode: string;
  rating: number;
  difficulty: number;
  comment: string;
  wouldTakeAgain: boolean;
}

export interface CreateProfessorReviewResult {
  review: Review;
  updatedAverageRating: number;
  updatedTotalReviews: number;
}

const SUBJECT_COLUMNS = 'id, code, name, credits, department, semester_suggested';
const SECTION_COLUMNS = 'id, professor_id, subject_id, cycle';
const REVIEW_COLUMNS =
  'id, professor_id, student_id, subject_code, rating, difficulty, comment, would_take_again, created_at';

const ACTIVE_ENROLLMENT_STATUSES = new Set([
  'ENROLLED',
  'IN_PROGRESS',
  'ACTIVE',
  'CURSANDO',
]);
const DROPPED_ENROLLMENT_STATUSES = new Set(['DROPPED', 'CANCELLED', 'WITHDRAWN', 'BAJA']);
const COMPLETED_ENROLLMENT_STATUSES = new Set(['COMPLETED', 'PASSED', 'FAILED', 'FINISHED']);

function normalizeCode(value: string | null | undefined): string {
  return (value ?? '').trim().toUpperCase();
}

function normalizeNameKey(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function mapReviewRow(row: ReviewRow): Review {
  return {
    id: row.id,
    professorId: row.professor_id,
    studentId: row.student_id,
    subjectCode: row.subject_code,
    rating: row.rating,
    difficulty: row.difficulty,
    comment: row.comment,
    wouldTakeAgain: row.would_take_again,
    createdAt: row.created_at,
  };
}

function clampIntegerScore(value: number, min = 1, max = 5): number {
  const rounded = Math.round(Number(value));
  if (!Number.isFinite(rounded)) {
    return min;
  }
  return Math.min(max, Math.max(min, rounded));
}

function isDroppedEnrollment(status: string | null | undefined): boolean {
  return DROPPED_ENROLLMENT_STATUSES.has(normalizeCode(status));
}

function resolveStudentSubjectStatus(
  enrollmentStatus: string,
  cycle: string,
  gradeRecord: StudentGradeRow | null,
): Exclude<StudentSubjectStatus, 'none'> {
  const normalizedStatus = normalizeCode(enrollmentStatus);
  const isCurrentCycle = normalizeCode(cycle) === normalizeCode(CURRENT_CYCLE);
  const hasNoFinalGrade = gradeRecord ? gradeRecord.passed === null : true;

  if (ACTIVE_ENROLLMENT_STATUSES.has(normalizedStatus)) {
    return isCurrentCycle || normalizedStatus === 'IN_PROGRESS' || normalizedStatus === 'CURSANDO'
      ? 'in_progress'
      : 'completed';
  }

  if (isCurrentCycle && !COMPLETED_ENROLLMENT_STATUSES.has(normalizedStatus) && hasNoFinalGrade) {
    return 'in_progress';
  }

  return 'completed';
}

function upsertProfessorSubjectRecord(
  professorMap: Map<string, Map<string, StudentSubjectRecord>>,
  professorId: string,
  key: string,
  record: StudentSubjectRecord,
): void {
  if (!key) {
    return;
  }
  const innerMap = getOrCreateMapEntry(
    professorMap,
    professorId,
    () => new Map<string, StudentSubjectRecord>(),
  );
  const existing = innerMap.get(key);
  if (
    !existing ||
    record.status === 'in_progress' ||
    (existing.status !== 'in_progress' &&
      normalizeCode(record.cycle) === normalizeCode(CURRENT_CYCLE))
  ) {
    innerMap.set(key, record);
  }
}

function recordProfessorSubjectCycle(
  professorCycleMap: Map<string, Map<string, Set<string>>>,
  professorId: string,
  key: string,
  cycle: string,
): void {
  if (!key || !cycle) {
    return;
  }
  const innerMap = getOrCreateMapEntry(
    professorCycleMap,
    professorId,
    () => new Map<string, Set<string>>(),
  );
  addValueToSetMap(innerMap, key, cycle);
}

function recordStudentEnrollmentEntry(
  maps: StudentEnrollmentMaps,
  professorId: string,
  subjectId: string,
  upperCode: string,
  cycle: string,
  status: Exclude<StudentSubjectStatus, 'none'>,
): void {
  addValueToSetMap(maps.cyclesByProfessor, professorId, cycle);

  const record: StudentSubjectRecord = { cycle, status };
  upsertProfessorSubjectRecord(maps.byProfAndId, professorId, subjectId, record);
  upsertProfessorSubjectRecord(maps.byProfAndCode, professorId, upperCode, record);
  recordProfessorSubjectCycle(maps.cyclesByProfAndId, professorId, subjectId, cycle);
  recordProfessorSubjectCycle(maps.cyclesByProfAndCode, professorId, upperCode, cycle);
}

function findMatchingProfessorId(
  target: { email?: string; fullName: string },
  professorsByEmail: Map<string, string>,
  professorsByName: Map<string, string>,
): string | null {
  const emailKey = (target.email ?? '').trim().toLowerCase();
  if (emailKey && professorsByEmail.has(emailKey)) {
    return professorsByEmail.get(emailKey) ?? null;
  }
  const nameKey = normalizeNameKey(target.fullName);
  return nameKey ? (professorsByName.get(nameKey) ?? null) : null;
}

function findBestStudentRecord(
  candidates: Array<StudentSubjectRecord | undefined>,
): StudentSubjectRecord | undefined {
  let completedMatch: StudentSubjectRecord | undefined;
  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }
    if (candidate.status === 'in_progress') {
      return candidate;
    }
    if (!completedMatch) {
      completedMatch = candidate;
    }
  }
  return completedMatch;
}

function computeReviewStats(ratings: number[]): { averageRating: number; totalReviews: number } {
  const totalReviews = ratings.length;
  if (totalReviews === 0) {
    return { averageRating: 0, totalReviews: 0 };
  }
  const sum = ratings.reduce((acc, value) => acc + value, 0);
  return {
    averageRating: Number((sum / totalReviews).toFixed(2)),
    totalReviews,
  };
}

/**
 * Fetches all professors from Supabase along with their subjects (enriched with names and
 * the active student's enrolled/completed courses when studentId is provided) and reviews.
 */
export async function getProfessorsDirectory(
  studentId?: string,
): Promise<ProfessorDirectoryItem[]> {
  const client = getSupabaseClient();

  const [
    professorsResponse,
    subjectsResponse,
    sectionsResponse,
    reviewsResponse,
    enrollmentsResponse,
    gradesResponse,
  ] = await Promise.all([
    client
      .from('professors')
      .select(PROFESSOR_COLUMNS)
      .order('full_name', { ascending: true })
      .returns<ProfessorDbRow[]>(),
    client.from('subjects').select(SUBJECT_COLUMNS).returns<SubjectRow[]>(),
    client.from('sections').select(SECTION_COLUMNS).returns<SectionRow[]>(),
    client
      .from('reviews')
      .select(REVIEW_COLUMNS)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .returns<ReviewRow[]>(),
    studentId
      ? client
          .from('enrollments')
          .select(
            'id, section_id, status, sections(id, professor_id, subject_id, cycle, subjects(id, code))',
          )
          .eq('student_id', studentId)
          .returns<StudentEnrollmentRow[]>()
      : Promise.resolve({ data: [] as StudentEnrollmentRow[], error: null }),
    studentId
      ? client
          .from('grade_records')
          .select('enrollment_id, passed, score')
          .eq('student_id', studentId)
          .returns<StudentGradeRow[]>()
      : Promise.resolve({ data: [] as StudentGradeRow[], error: null }),
  ]);

  const professorRows =
    unwrapSupabaseData(professorsResponse, '[professorsService] Error fetching professors:') ?? [];
  const subjectRows =
    unwrapSupabaseData(subjectsResponse, '[professorsService] Error fetching subjects:') ?? [];
  const sectionRows =
    unwrapSupabaseData(sectionsResponse, '[professorsService] Error fetching sections:') ?? [];
  const reviewRows =
    unwrapSupabaseData(reviewsResponse, '[professorsService] Error fetching reviews:') ?? [];
  const enrollmentRows =
    unwrapSupabaseData(
      enrollmentsResponse,
      '[professorsService] Error fetching student enrollments:',
    ) ?? [];
  const gradeRows =
    unwrapSupabaseData(gradesResponse, '[professorsService] Error fetching student grades:') ?? [];

  const professorsByEmail = new Map<string, string>();
  const professorsByName = new Map<string, string>();
  for (const profRow of professorRows) {
    if (profRow.email) {
      professorsByEmail.set(profRow.email.trim().toLowerCase(), profRow.id);
    }
    professorsByName.set(normalizeNameKey(profRow.full_name), profRow.id);
  }

  const subjectById = new Map<string, SubjectRow>();
  const subjectByCode = new Map<string, SubjectRow>();
  for (const subject of subjectRows) {
    subjectById.set(subject.id, subject);
    subjectByCode.set(normalizeCode(subject.code), subject);
  }

  const sectionById = new Map<string, SectionRow>();
  const normalizedCurrentCycle = normalizeCode(CURRENT_CYCLE);
  const currentCycleProfessorIds = new Set<string>();
  const pastCycleProfessorIds = new Set<string>();
  const pastCyclesByProfessor = new Map<string, Set<string>>();
  const sectionSubjectCodesByProfessor = new Map<string, Set<string>>();
  const currentSubjectCodesByProfessor = new Map<string, Set<string>>();
  const pastSubjectCodesByProfessor = new Map<string, Set<string>>();
  const subjectCyclesByProfessor = new Map<string, Map<string, Set<string>>>();
  const subjectIdsByProfessorAndCode = new Map<string, Map<string, Set<string>>>();

  for (const section of sectionRows) {
    sectionById.set(section.id, section);

    const isCurrent = normalizeCode(section.cycle) === normalizedCurrentCycle;
    if (isCurrent) {
      currentCycleProfessorIds.add(section.professor_id);
    } else {
      pastCycleProfessorIds.add(section.professor_id);
      addValueToSetMap(pastCyclesByProfessor, section.professor_id, section.cycle);
    }

    const subject = subjectById.get(section.subject_id);
    if (subject) {
      const upperCode = normalizeCode(subject.code);
      addValueToSetMap(sectionSubjectCodesByProfessor, section.professor_id, subject.code.trim());
      addValueToSetMap(
        isCurrent ? currentSubjectCodesByProfessor : pastSubjectCodesByProfessor,
        section.professor_id,
        upperCode,
      );

      recordProfessorSubjectCycle(
        subjectCyclesByProfessor,
        section.professor_id,
        upperCode,
        section.cycle,
      );
      recordProfessorSubjectCycle(
        subjectIdsByProfessorAndCode,
        section.professor_id,
        upperCode,
        subject.id,
      );
    }
  }

  const gradeByEnrollmentId = new Map<string, StudentGradeRow>();
  for (const gradeRow of gradeRows) {
    gradeByEnrollmentId.set(gradeRow.enrollment_id, gradeRow);
  }

  const enrollmentMaps: StudentEnrollmentMaps = {
    byProfAndId: new Map(),
    byProfAndCode: new Map(),
    cyclesByProfAndId: new Map(),
    cyclesByProfAndCode: new Map(),
    cyclesByProfessor: new Map(),
  };

  for (const enrollment of enrollmentRows) {
    if (isDroppedEnrollment(enrollment.status)) {
      continue;
    }

    const joinedSection = firstRelation(enrollment.sections);
    const section = joinedSection ?? sectionById.get(enrollment.section_id) ?? null;
    if (!section) {
      continue;
    }

    const joinedSubject = joinedSection ? firstRelation(joinedSection.subjects) : null;
    const catalogSubject = subjectById.get(section.subject_id);
    const subjectId = (joinedSubject?.id ?? section.subject_id ?? '').trim();
    const upperCode = normalizeCode(joinedSubject?.code ?? catalogSubject?.code);
    const gradeRecord = gradeByEnrollmentId.get(enrollment.id) ?? null;
    const status = resolveStudentSubjectStatus(enrollment.status, section.cycle, gradeRecord);

    recordStudentEnrollmentEntry(
      enrollmentMaps,
      section.professor_id,
      subjectId,
      upperCode,
      section.cycle,
      status,
    );
  }

  // Merge active 2026-B schedule enrollments from mockData when missing from Supabase enrollments
  if (studentId) {
    for (const scheduleEntry of getStudentEnrollments(CURRENT_CYCLE)) {
      if (isDroppedEnrollment(scheduleEntry.enrollment.status)) {
        continue;
      }

      const professorId = findMatchingProfessorId(
        scheduleEntry.professor,
        professorsByEmail,
        professorsByName,
      );
      if (!professorId) {
        continue;
      }

      const upperCode = normalizeCode(scheduleEntry.subject.code);
      const alreadyInCurrentCycle = enrollmentMaps.cyclesByProfAndCode
        .get(professorId)
        ?.get(upperCode)
        ?.has(CURRENT_CYCLE);
      if (alreadyInCurrentCycle) {
        continue;
      }

      const catalogSubject = subjectByCode.get(upperCode);
      const subjectId = catalogSubject?.id ?? scheduleEntry.subject.id;

      recordStudentEnrollmentEntry(
        enrollmentMaps,
        professorId,
        subjectId,
        upperCode,
        CURRENT_CYCLE,
        'in_progress',
      );

      currentCycleProfessorIds.add(professorId);
      addValueToSetMap(
        sectionSubjectCodesByProfessor,
        professorId,
        scheduleEntry.subject.code.trim(),
      );
      addValueToSetMap(currentSubjectCodesByProfessor, professorId, upperCode);
      recordProfessorSubjectCycle(subjectCyclesByProfessor, professorId, upperCode, CURRENT_CYCLE);
      recordProfessorSubjectCycle(subjectIdsByProfessorAndCode, professorId, upperCode, subjectId);
    }
  }

  // Group reviews by professor (already sorted newest-first)
  const reviewsByProfessor = new Map<string, Review[]>();
  for (const reviewRow of reviewRows) {
    const mapped = mapReviewRow(reviewRow);
    getOrCreateMapEntry(reviewsByProfessor, mapped.professorId, () => []).push(mapped);
  }

  const items: ProfessorDirectoryItem[] = professorRows.map((profRow) => {
    const professor = toProfessor(profRow);
    const profMapById = enrollmentMaps.byProfAndId.get(professor.id);
    const profMapByCode = enrollmentMaps.byProfAndCode.get(professor.id);
    const profCyclesById = enrollmentMaps.cyclesByProfAndId.get(professor.id);
    const profCyclesByCode = enrollmentMaps.cyclesByProfAndCode.get(professor.id);
    const studentCycles = Array.from(
      enrollmentMaps.cyclesByProfessor.get(professor.id) ?? [],
    ).sort(compareCyclesDesc);

    const orderedCodes: string[] = [];
    const seenCodes = new Set<string>();

    for (const rawCode of professor.subjectsTaught) {
      const code = rawCode.trim();
      const upper = normalizeCode(code);
      if (code && !seenCodes.has(upper)) {
        seenCodes.add(upper);
        orderedCodes.push(code);
      }
    }

    for (const sectionCode of sectionSubjectCodesByProfessor.get(professor.id) ?? []) {
      const upper = normalizeCode(sectionCode);
      if (!seenCodes.has(upper)) {
        seenCodes.add(upper);
        orderedCodes.push(sectionCode);
      }
    }

    const currentCodes = currentSubjectCodesByProfessor.get(professor.id);
    const pastCodes = pastSubjectCodesByProfessor.get(professor.id);
    const profSubjectCycles = subjectCyclesByProfessor.get(professor.id);
    const profSubjectIdsMap = subjectIdsByProfessorAndCode.get(professor.id);
    const pastCycles = Array.from(pastCyclesByProfessor.get(professor.id) ?? []).sort(
      compareCyclesDesc,
    );

    const subjects: ProfessorSubjectInfo[] = orderedCodes.map((code) => {
      const upper = normalizeCode(code);
      const subjectMeta = subjectByCode.get(upper);
      const profSubjectIds = Array.from(profSubjectIdsMap?.get(upper) ?? []);
      const candidateSubjectIds = subjectMeta
        ? Array.from(new Set([subjectMeta.id, ...profSubjectIds]))
        : profSubjectIds;

      const studentRecord = findBestStudentRecord([
        profMapByCode?.get(upper),
        ...candidateSubjectIds.map((id) => profMapById?.get(id)),
      ]);

      const subjectStudentCyclesSet = new Set<string>(profCyclesByCode?.get(upper) ?? []);
      for (const id of candidateSubjectIds) {
        for (const cycle of profCyclesById?.get(id) ?? []) {
          subjectStudentCyclesSet.add(cycle);
        }
      }

      const cycles = Array.from(profSubjectCycles?.get(upper) ?? []).sort(compareCyclesDesc);
      const studentStatus: StudentSubjectStatus = studentRecord?.status ?? 'none';

      return {
        code,
        name: subjectMeta?.name,
        cycles,
        inCurrentCycle: currentCodes?.has(upper) ?? false,
        inPastCycle: pastCodes?.has(upper) ?? false,
        takenByStudent: studentStatus !== 'none',
        studentStatus,
        studentCycle: studentRecord?.cycle,
        studentCycles: Array.from(subjectStudentCyclesSet).sort(compareCyclesDesc),
      };
    });

    const reviews = reviewsByProfessor.get(professor.id) ?? [];
    const { averageRating, totalReviews } = computeReviewStats(reviews.map((r) => r.rating));

    return {
      professor: {
        ...professor,
        averageRating,
        totalReviews,
        subjectsTaught: orderedCodes,
      },
      subjects,
      reviews,
      teachesCurrentCycle: currentCycleProfessorIds.has(professor.id),
      taughtPastCycle: pastCycleProfessorIds.has(professor.id),
      pastCycles,
      isStudentProfessor: studentCycles.length > 0,
      studentCycles,
    };
  });

  return items.sort((a, b) => {
    if (b.professor.averageRating !== a.professor.averageRating) {
      return b.professor.averageRating - a.professor.averageRating;
    }
    return a.professor.fullName.localeCompare(b.professor.fullName, 'es');
  });
}

/**
 * Inserts a new review into the `reviews` table (only if the student has a non-dropped
 * enrollment with that professor) and synchronizes the professor's aggregate counters.
 */
export async function submitProfessorReview(
  input: CreateProfessorReviewInput,
): Promise<CreateProfessorReviewResult> {
  const client = getSupabaseClient();

  const professorId = input.professorId.trim();
  const studentId = input.studentId.trim();
  const subjectCode = input.subjectCode.trim();
  const trimmedComment = input.comment.trim();

  if (!professorId) {
    throw new Error('Selecciona un profesor válido para evaluar.');
  }
  if (!studentId) {
    throw new Error('Debes iniciar sesión como estudiante para publicar una reseña.');
  }
  if (!subjectCode) {
    throw new Error('Selecciona la materia cursada con este docente.');
  }
  if (trimmedComment.length < 5) {
    throw new Error('Escribe un comentario de al menos 5 caracteres sobre tu experiencia.');
  }

  const [enrollmentCheckResponse, professorRowResponse] = await Promise.all([
    client
      .from('enrollments')
      .select('id, status, sections(professor_id)')
      .eq('student_id', studentId)
      .returns<
        Array<{
          id: string;
          status: string;
          sections: { professor_id: string } | { professor_id: string }[] | null;
        }>
      >(),
    client
      .from('professors')
      .select('id, full_name, email')
      .eq('id', professorId)
      .maybeSingle<{ id: string; full_name: string; email: string | null }>(),
  ]);

  const studentEnrollments =
    unwrapSupabaseData(
      enrollmentCheckResponse,
      '[professorsService] Error verifying student enrollment:',
    ) ?? [];

  const targetProfessor = unwrapSupabaseData(
    professorRowResponse,
    '[professorsService] Error verifying professor:',
  );

  const hasSupabaseEnrollment = studentEnrollments.some(
    (row) =>
      !isDroppedEnrollment(row.status) &&
      firstRelation(row.sections)?.professor_id === professorId,
  );

  const hasScheduleFallbackEnrollment = Boolean(
    targetProfessor &&
      getStudentEnrollments(CURRENT_CYCLE).some((entry) => {
        if (isDroppedEnrollment(entry.enrollment.status)) {
          return false;
        }
        const entryEmail = (entry.professor.email ?? '').trim().toLowerCase();
        const targetEmail = (targetProfessor.email ?? '').trim().toLowerCase();
        if (entryEmail && targetEmail && entryEmail === targetEmail) {
          return true;
        }
        return normalizeNameKey(entry.professor.fullName) === normalizeNameKey(targetProfessor.full_name);
      }),
  );

  if (!hasSupabaseEnrollment && !hasScheduleFallbackEnrollment) {
    throw new Error(
      'Solo puedes evaluar a docentes con los que hayas cursado o estés cursando una materia.',
    );
  }

  const rating = clampIntegerScore(input.rating, 1, 5);
  const difficulty = clampIntegerScore(input.difficulty, 1, 5);

  const insertResponse = await client
    .from('reviews')
    .insert({
      professor_id: professorId,
      student_id: studentId,
      subject_code: subjectCode,
      rating,
      difficulty,
      comment: trimmedComment,
      would_take_again: Boolean(input.wouldTakeAgain),
    })
    .select(REVIEW_COLUMNS)
    .single<ReviewRow>();

  const insertedRow = unwrapSupabaseData(
    insertResponse,
    '[professorsService] Error inserting review:',
  );
  if (!insertedRow) {
    throw new Error('No se recibió confirmación de la reseña guardada.');
  }

  const { data: allProfReviews, error: reviewsSummaryError } = await client
    .from('reviews')
    .select('rating')
    .eq('professor_id', professorId)
    .returns<Array<{ rating: number }>>();

  let updatedTotalReviews = 1;
  let updatedAverageRating = rating;

  if (!reviewsSummaryError && allProfReviews && allProfReviews.length > 0) {
    const stats = computeReviewStats(allProfReviews.map((row) => Number(row.rating) || 0));
    updatedTotalReviews = stats.totalReviews;
    updatedAverageRating = stats.averageRating;
  }

  const { error: updateError } = await client
    .from('professors')
    .update({
      average_rating: updatedAverageRating,
      total_reviews: updatedTotalReviews,
    })
    .eq('id', professorId);

  if (updateError) {
    console.warn(
      '[professorsService] Review inserted, but failed to update professor aggregate stats:',
      updateError,
    );
  }

  return {
    review: mapReviewRow(insertedRow),
    updatedAverageRating,
    updatedTotalReviews,
  };
}

/**
 * Subscribes to real-time changes on the `reviews` table so the directory stays in sync.
 */
export function subscribeToProfessorReviews(onReviewsChanged: () => void): () => void {
  const client = (() => {
    try {
      return getSupabaseClient();
    } catch {
      return null;
    }
  })();

  if (!client) {
    return () => {};
  }

  const channel = client
    .channel('professors-reviews-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'reviews',
      },
      () => {
        onReviewsChanged();
      },
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
