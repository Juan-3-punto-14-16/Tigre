import type {
  Enrollment,
  EnrollmentStatus,
  Professor,
  ScheduleSlot,
  Section,
  Subject,
} from '../types';
import { getStudentDebts, hasActiveDebts } from './debtsService';
import { calculateGradesSummary, getStudentGrades } from './gradesService';
import {
  CURRENT_CYCLE,
  PROFESSOR_COLUMNS,
  type ProfessorDbRow,
  firstRelation,
  getSupabaseClient,
  toProfessor,
  unwrapSupabaseData,
} from './supabaseHelpers';

export { CURRENT_CYCLE };

export type CalendarDay = ScheduleSlot['day'] | 'Sunday';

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

interface EnrollmentQueryRow {
  id: string;
  student_id: string;
  section_id: string;
  status: EnrollmentStatus;
  enrolled_at: string;
  sections: SectionJoinRow | SectionJoinRow[] | null;
}

export interface HomeEnrollmentItem {
  enrollment: Enrollment;
  section: Section;
  subject: Subject;
  professor: Professor;
}

export interface ScheduledClassEntry {
  item: HomeEnrollmentItem;
  slot: ScheduleSlot;
}

export interface HomeDashboardData {
  cycle: string;
  enrollments: HomeEnrollmentItem[];
  enrolledSubjectsCount: number;
  enrolledCredits: number;
  overallAverage: number | null;
  gradedCount: number;
  hasDebts: boolean;
  activeDebtsCount: number;
  pendingDebtAmount: number;
}

const ENROLLMENT_SELECT = [
  'id, student_id, section_id, status, enrolled_at,',
  'sections!inner(id, nrc, section_code, subject_id, professor_id, cycle, schedule, classroom, available_seats, total_seats,',
  'subjects(id, code, name, credits, department, semester_suggested),',
  `professors(${PROFESSOR_COLUMNS}))`,
].join(' ');

const VALID_SCHEDULE_DAYS: readonly ScheduleSlot['day'][] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const JS_DAY_TO_CALENDAR_DAY: readonly CalendarDay[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const DAY_LABELS_ES: Record<CalendarDay, string> = {
  Monday: 'Lunes',
  Tuesday: 'Martes',
  Wednesday: 'Miércoles',
  Thursday: 'Jueves',
  Friday: 'Viernes',
  Saturday: 'Sábado',
  Sunday: 'Domingo',
};

const MONTH_ABBR_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

function parseScheduleSlots(raw: unknown): ScheduleSlot[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw.filter((entry): entry is ScheduleSlot => {
    if (typeof entry !== 'object' || entry === null) {
      return false;
    }
    const slot = entry as Record<string, unknown>;
    return (
      VALID_SCHEDULE_DAYS.includes(slot.day as ScheduleSlot['day']) &&
      typeof slot.startTime === 'string' &&
      typeof slot.endTime === 'string'
    );
  });
}

function mapEnrollmentRow(row: EnrollmentQueryRow): HomeEnrollmentItem | null {
  const sectionRow = firstRelation(row.sections);
  const subjectRow = sectionRow ? firstRelation(sectionRow.subjects) : null;
  if (!sectionRow || !subjectRow) {
    return null;
  }

  const professorRow = firstRelation(sectionRow.professors);

  return {
    enrollment: {
      id: row.id,
      studentId: row.student_id,
      sectionId: row.section_id,
      status: row.status,
      enrolledAt: row.enrolled_at,
    },
    section: {
      id: sectionRow.id,
      nrc: sectionRow.nrc,
      sectionCode: sectionRow.section_code,
      subjectId: sectionRow.subject_id,
      professorId: sectionRow.professor_id,
      cycle: sectionRow.cycle,
      schedule: parseScheduleSlots(sectionRow.schedule),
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

/**
 * Returns the current local day of week and a formatted Spanish date label (e.g. "Viernes 04/Dic").
 */
export function getLocalTodayInfo(date = new Date()): {
  day: CalendarDay;
  dateLabel: string;
} {
  const day = JS_DAY_TO_CALENDAR_DAY[date.getDay()] ?? 'Monday';
  const dayNumber = String(date.getDate()).padStart(2, '0');
  const monthLabel = MONTH_ABBR_ES[date.getMonth()] ?? '';
  return {
    day,
    dateLabel: `${DAY_LABELS_ES[day]} ${dayNumber}/${monthLabel}`,
  };
}

/**
 * Filters active enrollments for the given day and sorts classes chronologically by startTime.
 */
export function getClassesForDay(
  enrollments: HomeEnrollmentItem[],
  day: CalendarDay,
): ScheduledClassEntry[] {
  if (day === 'Sunday') {
    return [];
  }

  return enrollments
    .flatMap((item) =>
      item.section.schedule
        .filter((slot) => slot.day === day)
        .map((slot) => ({ item, slot })),
    )
    .sort((a, b) => a.slot.startTime.localeCompare(b.slot.startTime));
}

/**
 * Fetches active enrollments for the student in the given cycle joined with sections, subjects, and professors.
 */
export async function getStudentCycleEnrollments(
  studentId: string,
  cycle = CURRENT_CYCLE,
): Promise<HomeEnrollmentItem[]> {
  if (!studentId) {
    return [];
  }

  const client = getSupabaseClient();
  const response = await client
    .from('enrollments')
    .select(ENROLLMENT_SELECT)
    .eq('student_id', studentId)
    .eq('status', 'enrolled')
    .eq('sections.cycle', cycle)
    .returns<EnrollmentQueryRow[]>();

  const rows = unwrapSupabaseData(response, '[homeService] Error fetching student enrollments:') ?? [];

  return rows
    .map(mapEnrollmentRow)
    .filter((item): item is HomeEnrollmentItem => item !== null && item.section.cycle === cycle)
    .sort((a, b) => a.subject.code.localeCompare(b.subject.code, 'es'));
}

/**
 * Aggregates real dashboard data for the authenticated student reusing debtsService and gradesService.
 */
export async function getHomeDashboardData(
  studentId: string,
  cycle = CURRENT_CYCLE,
): Promise<HomeDashboardData> {
  if (!studentId) {
    return {
      cycle,
      enrollments: [],
      enrolledSubjectsCount: 0,
      enrolledCredits: 0,
      overallAverage: null,
      gradedCount: 0,
      hasDebts: false,
      activeDebtsCount: 0,
      pendingDebtAmount: 0,
    };
  }

  const [enrollments, hasDebtsFlag, debtsSummary, gradeItems] = await Promise.all([
    getStudentCycleEnrollments(studentId, cycle),
    hasActiveDebts(studentId),
    getStudentDebts(studentId),
    getStudentGrades(studentId),
  ]);

  const gradesSummary = calculateGradesSummary(gradeItems);
  const enrolledCredits = enrollments.reduce((sum, item) => sum + item.subject.credits, 0);

  return {
    cycle,
    enrollments,
    enrolledSubjectsCount: enrollments.length,
    enrolledCredits,
    overallAverage: gradesSummary.overallAverage,
    gradedCount: gradesSummary.gradedCount,
    hasDebts: hasDebtsFlag || debtsSummary.active.length > 0,
    activeDebtsCount: debtsSummary.active.length,
    pendingDebtAmount: debtsSummary.totalPendingAmount,
  };
}
