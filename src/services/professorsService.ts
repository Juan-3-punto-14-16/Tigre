import type { Professor, Review } from '../types';
import { supabase } from './supabaseClient';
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

interface StudentEnrollmentSectionJoin {
  id: string;
  professor_id: string;
  subject_id: string;
  cycle: string;
}

interface StudentEnrollmentRow {
  id: string;
  status: 'enrolled' | 'dropped' | 'completed';
  sections: StudentEnrollmentSectionJoin | StudentEnrollmentSectionJoin[] | null;
}

export interface ProfessorSubjectInfo {
  code: string;
  name?: string;
  cycles: string[];
  inCurrentCycle: boolean;
  inPastCycle: boolean;
  takenByStudent: boolean;
  studentCycle?: string;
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

const SUBJECT_COLUMNS = 'id, code, name';
const SECTION_COLUMNS = 'id, professor_id, subject_id, cycle';
const REVIEW_COLUMNS =
  'id, professor_id, student_id, subject_code, rating, difficulty, comment, would_take_again, created_at';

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

function indexSubjects(subjects: SubjectRow[]) {
  const subjectById = new Map<string, SubjectRow>();
  const subjectByCode = new Map<string, SubjectRow>();

  for (const subject of subjects) {
    subjectById.set(subject.id, subject);
    subjectByCode.set(subject.code.toUpperCase(), subject);
  }

  return { subjectById, subjectByCode };
}

function indexSectionsByProfessor(
  sections: SectionRow[],
  subjectById: Map<string, SubjectRow>,
) {
  const currentCycleProfessorIds = new Set<string>();
  const pastCycleProfessorIds = new Set<string>();
  const pastCyclesByProfessor = new Map<string, Set<string>>();
  const sectionSubjectCodesByProfessor = new Map<string, Set<string>>();
  const currentSubjectCodesByProfessor = new Map<string, Set<string>>();
  const pastSubjectCodesByProfessor = new Map<string, Set<string>>();
  const subjectCyclesByProfessor = new Map<string, Map<string, Set<string>>>();

  for (const section of sections) {
    const isCurrent = section.cycle === CURRENT_CYCLE;
    if (isCurrent) {
      currentCycleProfessorIds.add(section.professor_id);
    } else {
      pastCycleProfessorIds.add(section.professor_id);
      addValueToSetMap(pastCyclesByProfessor, section.professor_id, section.cycle);
    }

    const subject = subjectById.get(section.subject_id);
    if (!subject) {
      continue;
    }

    addValueToSetMap(sectionSubjectCodesByProfessor, section.professor_id, subject.code);
    addValueToSetMap(
      isCurrent ? currentSubjectCodesByProfessor : pastSubjectCodesByProfessor,
      section.professor_id,
      subject.code,
    );

    const profSubjectCycles = getOrCreateMapEntry(
      subjectCyclesByProfessor,
      section.professor_id,
      () => new Map<string, Set<string>>(),
    );
    addValueToSetMap(profSubjectCycles, subject.code, section.cycle);
  }

  return {
    currentCycleProfessorIds,
    pastCycleProfessorIds,
    pastCyclesByProfessor,
    sectionSubjectCodesByProfessor,
    currentSubjectCodesByProfessor,
    pastSubjectCodesByProfessor,
    subjectCyclesByProfessor,
  };
}

function indexStudentEnrollments(
  enrollments: StudentEnrollmentRow[],
  subjectById: Map<string, SubjectRow>,
) {
  const studentSubjectsByProfessor = new Map<string, Map<string, string>>();
  const studentCyclesByProfessor = new Map<string, Set<string>>();

  for (const enrollment of enrollments) {
    if (enrollment.status === 'dropped') {
      continue;
    }
    const section = firstRelation(enrollment.sections);
    if (!section) {
      continue;
    }

    addValueToSetMap(studentCyclesByProfessor, section.professor_id, section.cycle);

    const subject = subjectById.get(section.subject_id);
    if (!subject) {
      continue;
    }

    const subjectMap = getOrCreateMapEntry(
      studentSubjectsByProfessor,
      section.professor_id,
      () => new Map<string, string>(),
    );
    if (!subjectMap.has(subject.code) || section.cycle === CURRENT_CYCLE) {
      subjectMap.set(subject.code, section.cycle);
    }
  }

  return { studentSubjectsByProfessor, studentCyclesByProfessor };
}

function groupReviewsByProfessor(reviews: ReviewRow[]): Map<string, Review[]> {
  const reviewsByProfessor = new Map<string, Review[]>();
  for (const reviewRow of reviews) {
    const mapped = mapReviewRow(reviewRow);
    getOrCreateMapEntry(reviewsByProfessor, mapped.professorId, () => []).push(mapped);
  }
  return reviewsByProfessor;
}

function collectUniqueSubjectCodes(
  taughtCodes: string[],
  sectionCodes: Iterable<string>,
): string[] {
  const orderedCodes: string[] = [];
  const seenCodes = new Set<string>();

  for (const rawCode of [...taughtCodes, ...sectionCodes]) {
    const code = rawCode.trim();
    const upper = code.toUpperCase();
    if (code && !seenCodes.has(upper)) {
      seenCodes.add(upper);
      orderedCodes.push(code);
    }
  }

  return orderedCodes;
}

/**
 * Fetches all professors from Supabase along with their subjects (enriched with names and
 * the active student's enrolled/completed courses when studentId is provided) and reviews.
 */
export async function getProfessorsDirectory(
  studentId?: string,
): Promise<ProfessorDirectoryItem[]> {
  const client = getSupabaseClient();

  const [professorsResponse, subjectsResponse, sectionsResponse, reviewsResponse, enrollmentsResponse] =
    await Promise.all([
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
        .returns<ReviewRow[]>(),
      studentId
        ? client
            .from('enrollments')
            .select('id, status, sections(id, professor_id, subject_id, cycle)')
            .eq('student_id', studentId)
            .neq('status', 'dropped')
            .returns<StudentEnrollmentRow[]>()
        : Promise.resolve({ data: [] as StudentEnrollmentRow[], error: null }),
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

  const { subjectById, subjectByCode } = indexSubjects(subjectRows);
  const sectionIndex = indexSectionsByProfessor(sectionRows, subjectById);
  const studentIndex = indexStudentEnrollments(enrollmentRows, subjectById);
  const reviewsByProfessor = groupReviewsByProfessor(reviewRows);

  const items: ProfessorDirectoryItem[] = professorRows.map((profRow) => {
    const professor = toProfessor(profRow);
    const studentSubjectMap = studentIndex.studentSubjectsByProfessor.get(professor.id);
    const studentCycles = Array.from(
      studentIndex.studentCyclesByProfessor.get(professor.id) ?? [],
    ).sort(compareCyclesDesc);

    const orderedCodes = collectUniqueSubjectCodes(
      professor.subjectsTaught,
      sectionIndex.sectionSubjectCodesByProfessor.get(professor.id) ?? [],
    );

    const currentCodes = sectionIndex.currentSubjectCodesByProfessor.get(professor.id);
    const pastCodes = sectionIndex.pastSubjectCodesByProfessor.get(professor.id);
    const profSubjectCycles = sectionIndex.subjectCyclesByProfessor.get(professor.id);
    const pastCycles = Array.from(
      sectionIndex.pastCyclesByProfessor.get(professor.id) ?? [],
    ).sort(compareCyclesDesc);

    const subjects: ProfessorSubjectInfo[] = orderedCodes.map((code) => {
      const subjectMeta = subjectByCode.get(code.toUpperCase());
      const studentCycle = studentSubjectMap?.get(code);
      const cycles = Array.from(profSubjectCycles?.get(code) ?? []).sort(compareCyclesDesc);

      return {
        code,
        name: subjectMeta?.name,
        cycles,
        inCurrentCycle: currentCodes?.has(code) ?? false,
        inPastCycle: pastCodes?.has(code) ?? false,
        takenByStudent: Boolean(studentCycle),
        studentCycle,
      };
    });

    return {
      professor: {
        ...professor,
        subjectsTaught: orderedCodes,
      },
      subjects,
      reviews: reviewsByProfessor.get(professor.id) ?? [],
      teachesCurrentCycle: sectionIndex.currentCycleProfessorIds.has(professor.id),
      taughtPastCycle: sectionIndex.pastCycleProfessorIds.has(professor.id),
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

function validateReviewInput(input: CreateProfessorReviewInput) {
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

  return {
    professorId,
    studentId,
    subjectCode,
    trimmedComment,
    rating: clampIntegerScore(input.rating, 1, 5),
    difficulty: clampIntegerScore(input.difficulty, 1, 5),
  };
}

/**
 * Inserts a new review into the `reviews` table and updates the professor's
 * `average_rating` and `total_reviews` counters in Supabase.
 */
export async function submitProfessorReview(
  input: CreateProfessorReviewInput,
): Promise<CreateProfessorReviewResult> {
  const client = getSupabaseClient();
  const { professorId, studentId, subjectCode, trimmedComment, rating, difficulty } =
    validateReviewInput(input);

  const profResponse = await client
    .from('professors')
    .select('average_rating, total_reviews')
    .eq('id', professorId)
    .single<{ average_rating: number | string; total_reviews: number }>();

  const profSnapshot = unwrapSupabaseData(
    profResponse,
    '[professorsService] Error reading professor stats before review:',
  );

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

  if (!profSnapshot || !insertedRow) {
    throw new Error('No se recibió respuesta válida de Supabase al guardar la reseña.');
  }

  const previousAverage = Number(profSnapshot.average_rating) || 0;
  const previousTotal = Math.max(0, Number(profSnapshot.total_reviews) || 0);
  const updatedTotalReviews = previousTotal + 1;
  const updatedAverageRating = Number(
    ((previousAverage * previousTotal + rating) / updatedTotalReviews).toFixed(2),
  );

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
  if (!supabase) {
    return () => {};
  }

  const channel = supabase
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
    void supabase?.removeChannel(channel);
  };
}
