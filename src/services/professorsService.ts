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
  student_id: string | null;
  subject_code: string | null;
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
  alreadyReviewedByStudent: boolean;
}

export interface ProfessorDirectoryItem {
  professor: Professor;
  subjects: ProfessorSubjectInfo[];
  reviews: Review[];
  teachesCurrentCycle: boolean;
  taughtPastCycle: boolean;
  pastCycles: string[];
  isStudentProfessor: boolean;
  hasActiveCurrentCycleEnrollment: boolean;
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

function mapReviewRow(row: ReviewRow): Review {
  return {
    id: row.id,
    professorId: (row.professor_id ?? '').trim(),
    studentId: (row.student_id ?? '').trim(),
    subjectCode: (row.subject_code ?? '').trim(),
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
    if (!hasNoFinalGrade) {
      return 'completed';
    }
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

function indexGradesByEnrollmentId(
  gradeRows: StudentGradeRow[],
): Map<string, StudentGradeRow> {
  const gradeByEnrollmentId = new Map<string, StudentGradeRow>();
  for (const gradeRow of gradeRows) {
    gradeByEnrollmentId.set(gradeRow.enrollment_id, gradeRow);
  }
  return gradeByEnrollmentId;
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

  const gradeByEnrollmentId = indexGradesByEnrollmentId(gradeRows);

  const enrollmentMaps: StudentEnrollmentMaps = {
    byProfAndId: new Map(),
    byProfAndCode: new Map(),
    cyclesByProfAndId: new Map(),
    cyclesByProfAndCode: new Map(),
    cyclesByProfessor: new Map(),
  };
  const studentProfessorIds = new Set<string>();
  const activeCurrentCycleProfessorIds = new Set<string>();
  const studentSubjectCodesByProfessor = new Map<string, Set<string>>();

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
    const rawCode = (joinedSubject?.code ?? catalogSubject?.code ?? '').trim();
    const upperCode = normalizeCode(rawCode);
    const gradeRecord = gradeByEnrollmentId.get(enrollment.id) ?? null;
    const status = resolveStudentSubjectStatus(enrollment.status, section.cycle, gradeRecord);

    studentProfessorIds.add(section.professor_id);
    if (rawCode) {
      addValueToSetMap(studentSubjectCodesByProfessor, section.professor_id, rawCode);
    }
    if (status === 'in_progress' && normalizeCode(section.cycle) === normalizedCurrentCycle) {
      activeCurrentCycleProfessorIds.add(section.professor_id);
    }

    recordStudentEnrollmentEntry(
      enrollmentMaps,
      section.professor_id,
      subjectId,
      upperCode,
      section.cycle,
      status,
    );
  }

  // Group reviews by professor (already sorted newest-first) and track student's reviewed subjects
  const normalizedStudentId = (studentId ?? '').trim();
  const reviewsByProfessor = new Map<string, Review[]>();
  const reviewedSubjectCodesByProfessor = new Map<string, Set<string>>();
  for (const reviewRow of reviewRows) {
    const mapped = mapReviewRow(reviewRow);
    getOrCreateMapEntry(reviewsByProfessor, mapped.professorId, () => []).push(mapped);

    const reviewStudentId = (reviewRow.student_id ?? '').trim();
    const reviewProfessorId = (reviewRow.professor_id ?? '').trim();
    const reviewSubjectCode = normalizeCode(reviewRow.subject_code);
    if (
      normalizedStudentId &&
      reviewStudentId === normalizedStudentId &&
      reviewProfessorId &&
      reviewSubjectCode
    ) {
      addValueToSetMap(reviewedSubjectCodesByProfessor, reviewProfessorId, reviewSubjectCode);
    }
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
    const appendUniqueCodes = (codes: Iterable<string>) => {
      for (const rawCode of codes) {
        const code = rawCode.trim();
        const upper = normalizeCode(code);
        if (code && !seenCodes.has(upper)) {
          seenCodes.add(upper);
          orderedCodes.push(code);
        }
      }
    };

    appendUniqueCodes(professor.subjectsTaught);
    appendUniqueCodes(sectionSubjectCodesByProfessor.get(professor.id) ?? []);
    appendUniqueCodes(studentSubjectCodesByProfessor.get(professor.id) ?? []);

    const currentCodes = currentSubjectCodesByProfessor.get(professor.id);
    const pastCodes = pastSubjectCodesByProfessor.get(professor.id);
    const profSubjectCycles = subjectCyclesByProfessor.get(professor.id);
    const profSubjectIdsMap = subjectIdsByProfessorAndCode.get(professor.id);
    const pastCycles = Array.from(pastCyclesByProfessor.get(professor.id) ?? []).sort(
      compareCyclesDesc,
    );
    const reviewedCodes = reviewedSubjectCodesByProfessor.get(professor.id.trim());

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
        alreadyReviewedByStudent: Boolean(upper && reviewedCodes?.has(upper)),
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
      isStudentProfessor: studentProfessorIds.has(professor.id),
      hasActiveCurrentCycleEnrollment: activeCurrentCycleProfessorIds.has(professor.id),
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
 * Inserts a new review into the `reviews` table (only if the student has a completed
 * enrollment with that professor for that subject and has not already reviewed that pair)
 * and synchronizes the professor's aggregate counters.
 */
export async function submitProfessorReview(
  input: CreateProfessorReviewInput,
): Promise<CreateProfessorReviewResult> {
  const client = getSupabaseClient();

  const professorId = input.professorId.trim();
  const studentId = input.studentId.trim();
  const subjectCode = input.subjectCode.trim();
  const normalizedTargetCode = normalizeCode(subjectCode);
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

  const [enrollmentCheckResponse, gradeCheckResponse, subjectsResponse, existingReviewsResponse] =
    await Promise.all([
      client
        .from('enrollments')
        .select(
          'id, section_id, status, sections(id, professor_id, subject_id, cycle, subjects(id, code))',
        )
        .eq('student_id', studentId)
        .returns<StudentEnrollmentRow[]>(),
      client
        .from('grade_records')
        .select('enrollment_id, passed, score')
        .eq('student_id', studentId)
        .returns<StudentGradeRow[]>(),
      client.from('subjects').select('id, code').returns<Array<{ id: string; code: string }>>(),
      client
        .from('reviews')
        .select('id, subject_code')
        .eq('student_id', studentId)
        .eq('professor_id', professorId)
        .returns<Array<{ id: string; subject_code: string }>>(),
    ]);

  const studentEnrollments =
    unwrapSupabaseData(
      enrollmentCheckResponse,
      '[professorsService] Error verifying student enrollment:',
    ) ?? [];
  const studentGrades =
    unwrapSupabaseData(gradeCheckResponse, '[professorsService] Error verifying student grades:') ??
    [];
  const subjectRows =
    unwrapSupabaseData(subjectsResponse, '[professorsService] Error verifying subjects:') ?? [];
  const existingReviews =
    unwrapSupabaseData(
      existingReviewsResponse,
      '[professorsService] Error checking existing reviews:',
    ) ?? [];

  const gradeByEnrollmentId = indexGradesByEnrollmentId(studentGrades);
  const subjectCodeById = new Map(subjectRows.map((row) => [row.id, normalizeCode(row.code)]));

  const matchingRecords: StudentSubjectRecord[] = [];
  for (const enrollment of studentEnrollments) {
    if (isDroppedEnrollment(enrollment.status)) {
      continue;
    }
    const section = firstRelation(enrollment.sections);
    if (!section || section.professor_id !== professorId) {
      continue;
    }
    const joinedSubject = firstRelation(section.subjects);
    const resolvedCode = normalizeCode(
      joinedSubject?.code ?? subjectCodeById.get(section.subject_id),
    );
    if (resolvedCode !== normalizedTargetCode) {
      continue;
    }
    const gradeRecord = gradeByEnrollmentId.get(enrollment.id) ?? null;
    matchingRecords.push({
      cycle: section.cycle,
      status: resolveStudentSubjectStatus(enrollment.status, section.cycle, gradeRecord),
    });
  }

  const resolvedStatus = findBestStudentRecord(matchingRecords)?.status ?? 'none';
  if (resolvedStatus === 'none') {
    throw new Error(
      'Solo puedes evaluar a docentes con los que hayas cursado la materia seleccionada.',
    );
  }
  if (resolvedStatus !== 'completed') {
    throw new Error(
      'Solo puedes evaluar una materia cuando ya la hayas concluido (Cursada), no mientras está en curso.',
    );
  }

  const alreadyReviewed = existingReviews.some(
    (row) => normalizeCode(row.subject_code) === normalizedTargetCode,
  );
  if (alreadyReviewed) {
    throw new Error('Ya publicaste una reseña para este docente en la materia seleccionada.');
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
