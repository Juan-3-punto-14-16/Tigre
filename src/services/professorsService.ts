import type { Professor, Review } from '../types';
import { supabase } from './supabaseClient';

export const CURRENT_CYCLE = '2026-B';

interface ProfessorRow {
  id: string;
  full_name: string;
  department: string;
  email: string | null;
  average_rating: number | string;
  total_reviews: number;
  subjects_taught: string[] | null;
}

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

const PROFESSOR_COLUMNS =
  'id, full_name, department, email, average_rating, total_reviews, subjects_taught';
const SUBJECT_COLUMNS = 'id, code, name, credits, department, semester_suggested';
const SECTION_COLUMNS = 'id, professor_id, subject_id, cycle';
const REVIEW_COLUMNS =
  'id, professor_id, student_id, subject_code, rating, difficulty, comment, would_take_again, created_at';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase no está configurado. Verifica las variables en .env.local.');
  }
  return supabase;
}

function unwrapRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function mapProfessorRow(row: ProfessorRow): Professor {
  return {
    id: row.id,
    fullName: row.full_name,
    department: row.department,
    email: row.email ?? undefined,
    averageRating: Number(row.average_rating) || 0,
    totalReviews: row.total_reviews ?? 0,
    subjectsTaught: row.subjects_taught ?? [],
  };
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

/**
 * Fetches all professors from Supabase along with their subjects (enriched with names and
 * the active student's enrolled/completed courses when studentId is provided) and reviews.
 */
export async function getProfessorsDirectory(
  studentId?: string,
): Promise<ProfessorDirectoryItem[]> {
  const client = requireSupabase();

  const [professorsResponse, subjectsResponse, sectionsResponse, reviewsResponse, enrollmentsResponse] =
    await Promise.all([
      client
        .from('professors')
        .select(PROFESSOR_COLUMNS)
        .order('full_name', { ascending: true })
        .returns<ProfessorRow[]>(),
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

  if (professorsResponse.error) {
    console.error('[professorsService] Error fetching professors:', professorsResponse.error);
    throw professorsResponse.error;
  }
  if (subjectsResponse.error) {
    console.error('[professorsService] Error fetching subjects:', subjectsResponse.error);
    throw subjectsResponse.error;
  }
  if (sectionsResponse.error) {
    console.error('[professorsService] Error fetching sections:', sectionsResponse.error);
    throw sectionsResponse.error;
  }
  if (reviewsResponse.error) {
    console.error('[professorsService] Error fetching reviews:', reviewsResponse.error);
    throw reviewsResponse.error;
  }
  if (enrollmentsResponse.error) {
    console.error(
      '[professorsService] Error fetching student enrollments:',
      enrollmentsResponse.error,
    );
    throw enrollmentsResponse.error;
  }

  const subjectById = new Map<string, SubjectRow>();
  const subjectByCode = new Map<string, SubjectRow>();
  for (const subject of subjectsResponse.data ?? []) {
    subjectById.set(subject.id, subject);
    subjectByCode.set(subject.code.toUpperCase(), subject);
  }

  const currentCycleProfessorIds = new Set<string>();
  const pastCycleProfessorIds = new Set<string>();
  const pastCyclesByProfessor = new Map<string, Set<string>>();
  const sectionSubjectCodesByProfessor = new Map<string, Set<string>>();
  const currentSubjectCodesByProfessor = new Map<string, Set<string>>();
  const pastSubjectCodesByProfessor = new Map<string, Set<string>>();
  const subjectCyclesByProfessor = new Map<string, Map<string, Set<string>>>();

  for (const section of sectionsResponse.data ?? []) {
    const isCurrent = section.cycle === CURRENT_CYCLE;
    if (isCurrent) {
      currentCycleProfessorIds.add(section.professor_id);
    } else {
      pastCycleProfessorIds.add(section.professor_id);
      let profPastCycles = pastCyclesByProfessor.get(section.professor_id);
      if (!profPastCycles) {
        profPastCycles = new Set<string>();
        pastCyclesByProfessor.set(section.professor_id, profPastCycles);
      }
      profPastCycles.add(section.cycle);
    }

    const subject = subjectById.get(section.subject_id);
    if (subject) {
      let codeSet = sectionSubjectCodesByProfessor.get(section.professor_id);
      if (!codeSet) {
        codeSet = new Set<string>();
        sectionSubjectCodesByProfessor.set(section.professor_id, codeSet);
      }
      codeSet.add(subject.code);

      const cycleMap = isCurrent ? currentSubjectCodesByProfessor : pastSubjectCodesByProfessor;
      let cycleCodeSet = cycleMap.get(section.professor_id);
      if (!cycleCodeSet) {
        cycleCodeSet = new Set<string>();
        cycleMap.set(section.professor_id, cycleCodeSet);
      }
      cycleCodeSet.add(subject.code);

      let profSubjectCycles = subjectCyclesByProfessor.get(section.professor_id);
      if (!profSubjectCycles) {
        profSubjectCycles = new Map<string, Set<string>>();
        subjectCyclesByProfessor.set(section.professor_id, profSubjectCycles);
      }
      let subjectCycleSet = profSubjectCycles.get(subject.code);
      if (!subjectCycleSet) {
        subjectCycleSet = new Set<string>();
        profSubjectCycles.set(subject.code, subjectCycleSet);
      }
      subjectCycleSet.add(section.cycle);
    }
  }

  // Map active student's subjects & cycles per professor
  const studentSubjectsByProfessor = new Map<string, Map<string, string>>();
  const studentCyclesByProfessor = new Map<string, Set<string>>();

  for (const enrollment of enrollmentsResponse.data ?? []) {
    if (enrollment.status === 'dropped') {
      continue;
    }
    const section = unwrapRelation(enrollment.sections);
    if (!section) {
      continue;
    }

    let cyclesSet = studentCyclesByProfessor.get(section.professor_id);
    if (!cyclesSet) {
      cyclesSet = new Set<string>();
      studentCyclesByProfessor.set(section.professor_id, cyclesSet);
    }
    cyclesSet.add(section.cycle);

    const subject = subjectById.get(section.subject_id);
    if (subject) {
      let subjectMap = studentSubjectsByProfessor.get(section.professor_id);
      if (!subjectMap) {
        subjectMap = new Map<string, string>();
        studentSubjectsByProfessor.set(section.professor_id, subjectMap);
      }
      if (!subjectMap.has(subject.code) || section.cycle === CURRENT_CYCLE) {
        subjectMap.set(subject.code, section.cycle);
      }
    }
  }

  // Group reviews by professor
  const reviewsByProfessor = new Map<string, Review[]>();
  for (const reviewRow of reviewsResponse.data ?? []) {
    const mapped = mapReviewRow(reviewRow);
    const list = reviewsByProfessor.get(mapped.professorId);
    if (list) {
      list.push(mapped);
    } else {
      reviewsByProfessor.set(mapped.professorId, [mapped]);
    }
  }

  const items: ProfessorDirectoryItem[] = (professorsResponse.data ?? []).map((profRow) => {
    const professor = mapProfessorRow(profRow);
    const studentSubjectMap = studentSubjectsByProfessor.get(professor.id);
    const studentCycles = Array.from(studentCyclesByProfessor.get(professor.id) ?? []).sort((a, b) =>
      b.localeCompare(a, 'es'),
    );

    const orderedCodes: string[] = [];
    const seenCodes = new Set<string>();

    for (const rawCode of professor.subjectsTaught) {
      const code = rawCode.trim();
      if (code && !seenCodes.has(code.toUpperCase())) {
        seenCodes.add(code.toUpperCase());
        orderedCodes.push(code);
      }
    }

    for (const sectionCode of sectionSubjectCodesByProfessor.get(professor.id) ?? []) {
      if (!seenCodes.has(sectionCode.toUpperCase())) {
        seenCodes.add(sectionCode.toUpperCase());
        orderedCodes.push(sectionCode);
      }
    }

    const currentCodes = currentSubjectCodesByProfessor.get(professor.id);
    const pastCodes = pastSubjectCodesByProfessor.get(professor.id);
    const profSubjectCycles = subjectCyclesByProfessor.get(professor.id);
    const pastCycles = Array.from(pastCyclesByProfessor.get(professor.id) ?? []).sort((a, b) =>
      b.localeCompare(a, 'es'),
    );

    const subjects: ProfessorSubjectInfo[] = orderedCodes.map((code) => {
      const subjectMeta = subjectByCode.get(code.toUpperCase());
      const studentCycle = studentSubjectMap?.get(code);
      const cycles = Array.from(profSubjectCycles?.get(code) ?? []).sort((a, b) =>
        b.localeCompare(a, 'es'),
      );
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

    const reviews = reviewsByProfessor.get(professor.id) ?? [];

    return {
      professor: {
        ...professor,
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
 * Inserts a new review into the `reviews` table and updates the professor's
 * `average_rating` and `total_reviews` counters in Supabase.
 */
export async function submitProfessorReview(
  input: CreateProfessorReviewInput,
): Promise<CreateProfessorReviewResult> {
  const client = requireSupabase();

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

  const rating = clampIntegerScore(input.rating, 1, 5);
  const difficulty = clampIntegerScore(input.difficulty, 1, 5);

  const { data: profSnapshot, error: profError } = await client
    .from('professors')
    .select('average_rating, total_reviews')
    .eq('id', professorId)
    .single<{ average_rating: number | string; total_reviews: number }>();

  if (profError) {
    console.error('[professorsService] Error reading professor stats before review:', profError);
    throw profError;
  }

  const { data: insertedRow, error: insertError } = await client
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

  if (insertError) {
    console.error('[professorsService] Error inserting review:', insertError);
    throw insertError;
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
