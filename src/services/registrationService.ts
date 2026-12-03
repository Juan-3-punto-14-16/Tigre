import type { EnrichedSection } from '../data/mockData';
import type {
  EnrollmentStatus,
  Professor,
  ScheduleSlot,
  Section,
  Subject,
} from '../types';
import { supabase } from './supabaseClient';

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

interface SectionOfferRow {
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

interface EnrollmentContextSectionJoin {
  id: string;
  section_code: string;
  subject_id: string;
  cycle: string;
  schedule: unknown;
  subjects: { id: string; name: string } | { id: string; name: string }[] | null;
}

interface EnrollmentContextRow {
  id: string;
  section_id: string;
  status: EnrollmentStatus;
  sections: EnrollmentContextSectionJoin | EnrollmentContextSectionJoin[] | null;
}

interface PassedGradeRow {
  id: string;
  passed: boolean | null;
  enrollments:
    | {
        sections: { subject_id: string } | { subject_id: string }[] | null;
      }
    | {
        sections: { subject_id: string } | { subject_id: string }[] | null;
      }[]
    | null;
}

export interface ActiveEnrollmentSummary {
  enrollmentId: string;
  sectionId: string;
  subjectId: string;
  subjectName: string;
  sectionCode: string;
  schedule: ScheduleSlot[];
}

export interface StudentRegistrationContext {
  activeEnrollments: ActiveEnrollmentSummary[];
  completedSubjectIds: string[];
}

export interface SectionRegistrationResult {
  sectionId: string;
  success: boolean;
  message: string;
}

export interface RegistrationConfirmationResult {
  succeededSectionIds: string[];
  failedResults: SectionRegistrationResult[];
  results: SectionRegistrationResult[];
}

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

function mapSectionRow(row: SectionOfferRow): Section {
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

function translateRpcError(message?: string, code?: string): string {
  const normalized = (message ?? '').toLowerCase();

  if (normalized.includes('student not found')) {
    return 'No se encontró el expediente del alumno en la base de datos.';
  }
  if (normalized.includes('student is not active')) {
    return 'Tu estatus académico no está activo para realizar inscripciones.';
  }
  if (normalized.includes('active debts')) {
    return 'La función de base de datos aún conserva una validación de adeudos; actualiza el esquema RPC en Supabase.';
  }
  if (normalized.includes('section not found')) {
    return 'La sección seleccionada ya no existe en la oferta académica.';
  }
  if (normalized.includes('no available seats')) {
    return 'La sección seleccionada se quedó sin cupos disponibles.';
  }
  if (normalized.includes('already enrolled in another section') || code === '23505') {
    return 'Ya tienes una inscripción activa en esta materia durante el ciclo seleccionado.';
  }

  return message?.trim()
    ? `No se pudo completar la inscripción: ${message}`
    : 'Ocurrió un error inesperado al registrar la materia.';
}

/**
 * Fetches all offered sections for the given academic cycle joined with Subject and Professor.
 */
export async function getAcademicOffer(cycle = '2026-B'): Promise<EnrichedSection[]> {
  const client = requireSupabase();

  const { data, error } = await client
    .from('sections')
    .select(
      'id, nrc, section_code, subject_id, professor_id, cycle, schedule, classroom, available_seats, total_seats, subjects(id, code, name, credits, department, semester_suggested), professors(id, full_name, department, email, average_rating, total_reviews, subjects_taught)',
    )
    .eq('cycle', cycle)
    .order('nrc', { ascending: true })
    .returns<SectionOfferRow[]>();

  if (error) {
    console.error('[registrationService] Error fetching academic offer:', error);
    throw error;
  }

  const enriched: EnrichedSection[] = [];

  for (const row of data ?? []) {
    const subjectRow = unwrapRelation(row.subjects);
    const professorRow = unwrapRelation(row.professors);
    if (!subjectRow || !professorRow) {
      continue;
    }

    enriched.push({
      section: mapSectionRow(row),
      subject: mapSubjectRow(subjectRow),
      professor: mapProfessorRow(professorRow),
    });
  }

  return enriched.sort((a, b) => {
    const codeCompare = a.subject.code.localeCompare(b.subject.code, 'es');
    if (codeCompare !== 0) {
      return codeCompare;
    }
    return a.section.sectionCode.localeCompare(b.section.sectionCode, 'es');
  });
}

/**
 * Fetches the student's active enrollments for the cycle and the subject IDs already passed/completed.
 * Does not query or block by debts.
 */
export async function getStudentRegistrationContext(
  studentId: string,
  cycle = '2026-B',
): Promise<StudentRegistrationContext> {
  if (!studentId) {
    return { activeEnrollments: [], completedSubjectIds: [] };
  }

  const client = requireSupabase();

  const [enrollmentsResponse, passedGradesResponse] = await Promise.all([
    client
      .from('enrollments')
      .select(
        'id, section_id, status, sections(id, section_code, subject_id, cycle, schedule, subjects(id, name))',
      )
      .eq('student_id', studentId)
      .returns<EnrollmentContextRow[]>(),
    client
      .from('grade_records')
      .select('id, passed, enrollments(sections(subject_id))')
      .eq('student_id', studentId)
      .eq('passed', true)
      .returns<PassedGradeRow[]>(),
  ]);

  if (enrollmentsResponse.error) {
    console.error(
      '[registrationService] Error fetching student enrollments:',
      enrollmentsResponse.error,
    );
    throw enrollmentsResponse.error;
  }

  if (passedGradesResponse.error) {
    console.error(
      '[registrationService] Error fetching passed grade records:',
      passedGradesResponse.error,
    );
    throw passedGradesResponse.error;
  }

  const activeEnrollments: ActiveEnrollmentSummary[] = [];
  const completedSubjectIds = new Set<string>();

  for (const row of enrollmentsResponse.data ?? []) {
    const section = unwrapRelation(row.sections);
    if (!section) {
      continue;
    }

    if (row.status === 'completed') {
      completedSubjectIds.add(section.subject_id);
      continue;
    }

    if (row.status === 'enrolled' && section.cycle === cycle) {
      const subject = unwrapRelation(section.subjects);
      activeEnrollments.push({
        enrollmentId: row.id,
        sectionId: row.section_id,
        subjectId: section.subject_id,
        subjectName: subject?.name ?? 'Materia inscrita',
        sectionCode: section.section_code,
        schedule: parseScheduleSlots(section.schedule),
      });
    }
  }

  for (const gradeRow of passedGradesResponse.data ?? []) {
    if (gradeRow.passed !== true) {
      continue;
    }
    const enrollment = unwrapRelation(gradeRow.enrollments);
    const section = unwrapRelation(enrollment?.sections);
    if (section?.subject_id) {
      completedSubjectIds.add(section.subject_id);
    }
  }

  return {
    activeEnrollments,
    completedSubjectIds: Array.from(completedSubjectIds),
  };
}

/**
 * Registers the student into each selected section via the PostgreSQL RPC enroll_student_in_section.
 */
export async function confirmStudentRegistration(
  studentId: string,
  sectionIds: string[],
): Promise<RegistrationConfirmationResult> {
  const client = requireSupabase();
  const succeededSectionIds: string[] = [];
  const failedResults: SectionRegistrationResult[] = [];
  const results: SectionRegistrationResult[] = [];

  for (const sectionId of sectionIds) {
    const { error } = await client.rpc('enroll_student_in_section', {
      p_student_id: studentId,
      p_section_id: sectionId,
    });

    if (error) {
      console.error(
        `[registrationService] RPC enroll_student_in_section failed for ${sectionId}:`,
        error,
      );
      const result: SectionRegistrationResult = {
        sectionId,
        success: false,
        message: translateRpcError(error.message, error.code),
      };
      failedResults.push(result);
      results.push(result);
    } else {
      const result: SectionRegistrationResult = {
        sectionId,
        success: true,
        message: 'Materia registrada correctamente.',
      };
      succeededSectionIds.push(sectionId);
      results.push(result);
    }
  }

  return {
    succeededSectionIds,
    failedResults,
    results,
  };
}

/**
 * Drops a current-cycle enrollment (cascading its ungraded grade_records row)
 * and restores +1 available seat in the corresponding section.
 */
export async function dropStudentEnrollment(
  enrollmentId: string,
  sectionId: string,
): Promise<void> {
  const client = requireSupabase();

  const { data: deletedRow, error: deleteError } = await client
    .from('enrollments')
    .delete()
    .eq('id', enrollmentId)
    .select('id')
    .maybeSingle<{ id: string }>();

  if (deleteError) {
    console.error('[registrationService] Error dropping enrollment:', deleteError);
    throw deleteError;
  }

  if (!deletedRow) {
    throw new Error('La inscripción ya había sido dada de baja o no se encontró.');
  }

  const { data: sectionRow, error: sectionError } = await client
    .from('sections')
    .select('available_seats, total_seats')
    .eq('id', sectionId)
    .single<{ available_seats: number; total_seats: number }>();

  if (sectionError) {
    console.error('[registrationService] Error reading section seats after drop:', sectionError);
    throw sectionError;
  }

  const updatedSeats = Math.min(sectionRow.total_seats, sectionRow.available_seats + 1);

  const { error: updateError } = await client
    .from('sections')
    .update({ available_seats: updatedSeats })
    .eq('id', sectionId);

  if (updateError) {
    console.error('[registrationService] Error restoring available_seats:', updateError);
    throw updateError;
  }
}
