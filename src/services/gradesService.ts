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
import {
  CURRENT_CYCLE,
  PROFESSOR_COLUMNS,
  type ProfessorDbRow,
  compareCyclesDesc,
  firstRelation,
  getOrCreateMapEntry,
  getSupabaseClient,
  toProfessor,
  unwrapSupabaseData,
} from './supabaseHelpers';

export { CURRENT_CYCLE };

interface SubjectJoinRow {
  id: string;
  code: string;
  name: string;
  credits: number;
  department: string;
  semester_suggested: number | null;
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
  professors: ProfessorDbRow | ProfessorDbRow[] | null;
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

interface GradeMetrics {
  average: number | null;
  gradedCount: number;
  passedCount: number;
  failedCount: number;
  inProgressCount: number;
  totalCredits: number;
  earnedCredits: number;
}

const GRADE_RECORD_SELECT = [
  'id, student_id, enrollment_id, score, passed, grade_type',
  'enrollments(id, student_id, section_id, status, enrolled_at,',
  'sections(id, nrc, section_code, subject_id, professor_id, cycle, schedule, classroom, available_seats, total_seats,',
  'subjects(id, code, name, credits, department, semester_suggested),',
  `professors(${PROFESSOR_COLUMNS})))`,
].join(' ');

const SCHEDULE_DAYS: readonly ScheduleSlot['day'][] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function isValidScheduleSlot(entry: unknown): entry is ScheduleSlot {
  if (typeof entry !== 'object' || entry === null) {
    return false;
  }
  const slot = entry as Record<string, unknown>;
  return (
    SCHEDULE_DAYS.includes(slot.day as ScheduleSlot['day']) &&
    typeof slot.startTime === 'string' &&
    typeof slot.endTime === 'string'
  );
}

function resolveScoreAndPassed(
  rawScore: number | string | null | undefined,
  rawPassed: boolean | null,
): { score: number | null; passed: boolean | null } {
  const numeric = rawScore === null || rawScore === undefined ? NaN : Number(rawScore);
  const score = Number.isFinite(numeric) ? numeric : null;
  const passed = typeof rawPassed === 'boolean' ? rawPassed : score !== null ? score >= 60 : null;
  return { score, passed };
}

function buildStudentGradeItem(row: GradeRecordQueryRow): StudentGradeItem | null {
  const enrollmentRow = firstRelation(row.enrollments);
  if (!enrollmentRow || enrollmentRow.status === 'dropped') {
    return null;
  }

  const sectionRow = firstRelation(enrollmentRow.sections);
  const subjectRow = sectionRow ? firstRelation(sectionRow.subjects) : null;
  if (!sectionRow || !subjectRow) {
    return null;
  }

  const professorRow = firstRelation(sectionRow.professors);
  const { score, passed } = resolveScoreAndPassed(row.score, row.passed);

  return {
    grade: {
      id: row.id,
      studentId: row.student_id,
      enrollmentId: row.enrollment_id,
      score,
      passed,
      gradeType: row.grade_type,
    },
    enrollment: {
      id: enrollmentRow.id,
      studentId: enrollmentRow.student_id,
      sectionId: enrollmentRow.section_id,
      status: enrollmentRow.status,
      enrolledAt: enrollmentRow.enrolled_at,
    },
    section: {
      id: sectionRow.id,
      nrc: sectionRow.nrc,
      sectionCode: sectionRow.section_code,
      subjectId: sectionRow.subject_id,
      professorId: sectionRow.professor_id,
      cycle: sectionRow.cycle,
      schedule: Array.isArray(sectionRow.schedule)
        ? sectionRow.schedule.filter(isValidScheduleSlot)
        : [],
      classroom: sectionRow.classroom,
      availableSeats: sectionRow.available_seats,
      totalSeats: sectionRow.total_seats,
    },
    subject: {
      id: subjectRow.id,
      code: subjectRow.code,
      name: subjectRow.name,
      credits: subjectRow.credits,
      department: subjectRow.department,
      semesterSuggested: subjectRow.semester_suggested ?? undefined,
    },
    professor: professorRow
      ? toProfessor(professorRow)
      : {
          id: sectionRow.professor_id,
          fullName: 'Profesor por asignar',
          department: subjectRow.department,
          averageRating: 0,
          totalReviews: 0,
          subjectsTaught: [],
        },
  };
}

function computeGradeMetrics(items: StudentGradeItem[]): GradeMetrics {
  let gradedCount = 0;
  let passedCount = 0;
  let failedCount = 0;
  let inProgressCount = 0;
  let totalCredits = 0;
  let earnedCredits = 0;
  let scoreTotal = 0;

  for (const { grade, subject } of items) {
    totalCredits += subject.credits;

    if (grade.score !== null) {
      gradedCount += 1;
      scoreTotal += grade.score;
    }

    if (grade.passed === true) {
      passedCount += 1;
      earnedCredits += subject.credits;
    } else if (grade.passed === false) {
      failedCount += 1;
    }

    if (isGradeInProgress(grade)) {
      inProgressCount += 1;
    }
  }

  return {
    average: gradedCount > 0 ? scoreTotal / gradedCount : null,
    gradedCount,
    passedCount,
    failedCount,
    inProgressCount,
    totalCredits,
    earnedCredits,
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
  return computeGradeMetrics(items).average;
}

/**
 * Groups grade items by academic cycle (newest first) and computes per-cycle stats and averages.
 */
export function groupGradesByCycle(items: StudentGradeItem[]): CycleGradesGroup[] {
  const cycleMap = new Map<string, StudentGradeItem[]>();

  for (const item of items) {
    getOrCreateMapEntry(cycleMap, item.section.cycle, () => []).push(item);
  }

  const sortedCycles = Array.from(cycleMap.keys()).sort(compareCyclesDesc);

  return sortedCycles.map((cycle) => {
    const cycleItems = [...(cycleMap.get(cycle) ?? [])].sort((a, b) =>
      a.subject.code.localeCompare(b.subject.code, 'es'),
    );

    return {
      cycle,
      items: cycleItems,
      ...computeGradeMetrics(cycleItems),
    };
  });
}

/**
 * Computes overall academic summary metrics across the student's grade history.
 */
export function calculateGradesSummary(items: StudentGradeItem[]): GradesSummary {
  const metrics = computeGradeMetrics(items);

  return {
    overallAverage: metrics.average,
    gradedCount: metrics.gradedCount,
    passedCount: metrics.passedCount,
    failedCount: metrics.failedCount,
    inProgressCount: metrics.inProgressCount,
    totalCreditsInHistory: metrics.totalCredits,
    earnedCreditsInHistory: metrics.earnedCredits,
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

  const client = getSupabaseClient();
  const response = await client
    .from('grade_records')
    .select(GRADE_RECORD_SELECT)
    .eq('student_id', studentId)
    .returns<GradeRecordQueryRow[]>();

  const rows = unwrapSupabaseData(response, '[gradesService] Error fetching student grades:') ?? [];
  const items = rows
    .map(buildStudentGradeItem)
    .filter((item): item is StudentGradeItem => item !== null);

  const filtered =
    cycle && cycle !== 'ALL' ? items.filter((item) => item.section.cycle === cycle) : items;

  return filtered.sort((a, b) => {
    const cycleCompare = compareCyclesDesc(a.section.cycle, b.section.cycle);
    return cycleCompare !== 0 ? cycleCompare : a.subject.code.localeCompare(b.subject.code, 'es');
  });
}
