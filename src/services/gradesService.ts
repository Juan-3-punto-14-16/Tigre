import type {
  Enrollment,
  EnrollmentStatus,
  GradeRecord,
  GradeType,
  Professor,
  ScheduleSlot,
  Section,
  Subject,
} from '../types';
import { supabase } from './supabaseClient';

export const CURRENT_CYCLE = '2026-B';

interface SubjectJoinRow {
  id: string;
  code: string;
  name: string;
  credits: number;
  department: string;
  semester_suggested: number | null;
}

interface ProfessorJoinRow {
  id: string;
  full_name: string;
  department: string;
  email: string | null;
  average_rating: number | string;
  total_reviews: number;
  subjects_taught: string[] | null;
}

interface SectionJoinRow {
  id: string;
  nrc: string;
  section_code: string;
  subject_id: string;
  professor_id: string;
  cycle: string;
  schedule: unknown;
  classroom: string;
  available_seats: number;
  total_seats: number;
  subjects: SubjectJoinRow | SubjectJoinRow[] | null;
  professors: ProfessorJoinRow | ProfessorJoinRow[] | null;
}

interface EnrollmentJoinRow {
  id: string;
  student_id: string;
  section_id: string;
  status: EnrollmentStatus;
  enrolled_at: string;
  sections: SectionJoinRow | SectionJoinRow[] | null;
}

interface GradeRecordQueryRow {
  id: string;
  student_id: string;
  enrollment_id: string;
  score: number | string | null;
  passed: boolean | null;
  grade_type: GradeType;
  enrollments: EnrollmentJoinRow | EnrollmentJoinRow[] | null;
}

export interface StudentGradeItem {
  grade: GradeRecord;
  enrollment: Enrollment;
  section: Section;
  subject: Subject;
  professor: Professor;
}

export interface CycleGradesGroup {
  cycle: string;
  items: StudentGradeItem[];
  average: number | null;
  gradedCount: number;
  passedCount: number;
  failedCount: number;
  inProgressCount: number;
  totalCredits: number;
  earnedCredits: number;
}

export interface GradesSummary {
  overallAverage: number | null;
  gradedCount: number;
  passedCount: number;
  failedCount: number;
  inProgressCount: number;
  totalCreditsInHistory: number;
  earnedCreditsInHistory: number;
}

const GRADE_RECORD_SELECT = [
  'id, student_id, enrollment_id, score, passed, grade_type',
  'enrollments(id, student_id, section_id, status, enrolled_at,',
  'sections(id, nrc, section_code, subject_id, professor_id, cycle, schedule, classroom, available_seats, total_seats,',
  'subjects(id, code, name, credits, department, semester_suggested),',
  'professors(id, full_name, department, email, average_rating, total_reviews, subjects_taught)))',
].join(' ');

const VALID_DAYS = new Set<ScheduleSlot['day']>([
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]);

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

function parseScheduleSlots(raw: unknown): ScheduleSlot[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw.filter((item): item is ScheduleSlot => {
    if (!item || typeof item !== 'object') {
      return false;
    }
    const slot = item as Partial<ScheduleSlot>;
    return (
      typeof slot.day === 'string' &&
      VALID_DAYS.has(slot.day) &&
      typeof slot.startTime === 'string' &&
      typeof slot.endTime === 'string'
    );
  });
}

function parseNumericScore(rawScore: number | string | null | undefined): number | null {
  if (rawScore === null || rawScore === undefined) {
    return null;
  }
  const numeric = Number(rawScore);
  return Number.isFinite(numeric) ? numeric : null;
}

function mapSubjectRow(row: SubjectJoinRow): Subject {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    credits: row.credits,
    department: row.department,
    semesterSuggested: row.semester_suggested ?? undefined,
  };
}

function mapProfessorRow(row: ProfessorJoinRow): Professor {
  return {
    id: row.id,
    fullName: row.full_name,
    department: row.department,
    email: row.email ?? undefined,
    averageRating: Number(row.average_rating),
    totalReviews: row.total_reviews,
    subjectsTaught: row.subjects_taught ?? [],
  };
}

function mapSectionRow(row: SectionJoinRow): Section {
  return {
    id: row.id,
    nrc: row.nrc,
    sectionCode: row.section_code,
    subjectId: row.subject_id,
    professorId: row.professor_id,
    cycle: row.cycle,
    schedule: parseScheduleSlots(row.schedule),
    classroom: row.classroom,
    availableSeats: row.available_seats,
    totalSeats: row.total_seats,
  };
}

function mapEnrollmentRow(row: EnrollmentJoinRow): Enrollment {
  return {
    id: row.id,
    studentId: row.student_id,
    sectionId: row.section_id,
    status: row.status,
    enrolledAt: row.enrolled_at,
  };
}

function mapGradeRecordRow(row: GradeRecordQueryRow): GradeRecord {
  const score = parseNumericScore(row.score);
  const passed =
    typeof row.passed === 'boolean' ? row.passed : score !== null ? score >= 60 : null;

  return {
    id: row.id,
    studentId: row.student_id,
    enrollmentId: row.enrollment_id,
    score,
    passed,
    gradeType: row.grade_type,
  };
}

/**
 * Returns true when a grade record belongs to a course currently in progress without a final resolution.
 */
export function isGradeInProgress(grade: GradeRecord): boolean {
  return grade.score === null && grade.passed === null;
}

/**
 * Computes the arithmetic average across items with a numeric score.
 */
export function calculateAverageScore(items: StudentGradeItem[]): number | null {
  const scoredItems = items.filter((item) => item.grade.score !== null);
  if (scoredItems.length === 0) {
    return null;
  }

  const total = scoredItems.reduce((sum, item) => sum + (item.grade.score ?? 0), 0);
  return total / scoredItems.length;
}

/**
 * Groups grade items by academic cycle (newest first) and computes per-cycle stats and averages.
 */
export function groupGradesByCycle(items: StudentGradeItem[]): CycleGradesGroup[] {
  const cycleMap = new Map<string, StudentGradeItem[]>();

  for (const item of items) {
    const cycle = item.section.cycle;
    const existing = cycleMap.get(cycle);
    if (existing) {
      existing.push(item);
    } else {
      cycleMap.set(cycle, [item]);
    }
  }

  const sortedCycles = Array.from(cycleMap.keys()).sort((a, b) => b.localeCompare(a, 'es'));

  return sortedCycles.map((cycle) => {
    const cycleItems = [...(cycleMap.get(cycle) ?? [])].sort((a, b) =>
      a.subject.code.localeCompare(b.subject.code, 'es'),
    );

    const gradedCount = cycleItems.filter((item) => item.grade.score !== null).length;
    const passedCount = cycleItems.filter((item) => item.grade.passed === true).length;
    const failedCount = cycleItems.filter((item) => item.grade.passed === false).length;
    const inProgressCount = cycleItems.filter((item) => isGradeInProgress(item.grade)).length;
    const totalCredits = cycleItems.reduce((sum, item) => sum + item.subject.credits, 0);
    const earnedCredits = cycleItems
      .filter((item) => item.grade.passed === true)
      .reduce((sum, item) => sum + item.subject.credits, 0);

    return {
      cycle,
      items: cycleItems,
      average: calculateAverageScore(cycleItems),
      gradedCount,
      passedCount,
      failedCount,
      inProgressCount,
      totalCredits,
      earnedCredits,
    };
  });
}

/**
 * Computes overall academic summary metrics across the student's grade history.
 */
export function calculateGradesSummary(items: StudentGradeItem[]): GradesSummary {
  const gradedCount = items.filter((item) => item.grade.score !== null).length;
  const passedCount = items.filter((item) => item.grade.passed === true).length;
  const failedCount = items.filter((item) => item.grade.passed === false).length;
  const inProgressCount = items.filter((item) => isGradeInProgress(item.grade)).length;
  const totalCreditsInHistory = items.reduce((sum, item) => sum + item.subject.credits, 0);
  const earnedCreditsInHistory = items
    .filter((item) => item.grade.passed === true)
    .reduce((sum, item) => sum + item.subject.credits, 0);

  return {
    overallAverage: calculateAverageScore(items),
    gradedCount,
    passedCount,
    failedCount,
    inProgressCount,
    totalCreditsInHistory,
    earnedCreditsInHistory,
  };
}

/**
 * Fetches the authenticated student's grade history joined with enrollments, sections, subjects, and professors.
 */
export async function getStudentGrades(
  studentId: string,
  cycle?: string,
): Promise<StudentGradeItem[]> {
  if (!studentId) {
    return [];
  }

  const client = requireSupabase();

  const { data, error } = await client
    .from('grade_records')
    .select(GRADE_RECORD_SELECT)
    .eq('student_id', studentId)
    .returns<GradeRecordQueryRow[]>();

  if (error) {
    console.error('[gradesService] Error fetching student grades:', error);
    throw error;
  }

  const items: StudentGradeItem[] = [];

  for (const row of data ?? []) {
    const enrollmentRow = unwrapRelation(row.enrollments);
    if (!enrollmentRow || enrollmentRow.status === 'dropped') {
      continue;
    }

    const sectionRow = unwrapRelation(enrollmentRow.sections);
    if (!sectionRow) {
      continue;
    }

    const subjectRow = unwrapRelation(sectionRow.subjects);
    if (!subjectRow) {
      continue;
    }

    const professorRow = unwrapRelation(sectionRow.professors);

    const professor: Professor = professorRow
      ? mapProfessorRow(professorRow)
      : {
          id: sectionRow.professor_id,
          fullName: 'Profesor por asignar',
          department: subjectRow.department,
          averageRating: 0,
          totalReviews: 0,
          subjectsTaught: [],
        };

    items.push({
      grade: mapGradeRecordRow(row),
      enrollment: mapEnrollmentRow(enrollmentRow),
      section: mapSectionRow(sectionRow),
      subject: mapSubjectRow(subjectRow),
      professor,
    });
  }

  const filtered =
    cycle && cycle !== 'ALL' ? items.filter((item) => item.section.cycle === cycle) : items;

  return filtered.sort((a, b) => {
    const cycleCompare = b.section.cycle.localeCompare(a.section.cycle, 'es');
    if (cycleCompare !== 0) {
      return cycleCompare;
    }
    return a.subject.code.localeCompare(b.subject.code, 'es');
  });
}
