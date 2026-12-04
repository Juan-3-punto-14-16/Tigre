import type { Workshop, WorkshopEnrollment } from '../types';
import { getSupabaseClient, unwrapSupabaseData } from './supabaseHelpers';

interface WorkshopRow {
  id: string;
  title: string;
  category: Workshop['category'];
  instructor: string;
  schedule: string;
  location: string;
  available_seats: number;
  total_seats: number;
  credits_value: number | null;
  description: string;
}

interface WorkshopEnrollmentRow {
  id: string;
  student_id: string;
  workshop_id: string;
  enrolled_at: string;
}

interface EnrollWorkshopRpcRow {
  enrollment_id: string;
  student_id: string;
  workshop_id: string;
  enrolled_at: string;
  available_seats: number;
}

interface DropWorkshopRpcRow {
  dropped_enrollment_id: string;
  student_id: string;
  workshop_id: string;
  available_seats: number;
}

export interface EnrolledWorkshopItem {
  workshop: Workshop;
  enrollment: WorkshopEnrollment;
}

export interface WorkshopsOverview {
  enrolled: EnrolledWorkshopItem[];
  available: Workshop[];
}

export interface EnrollWorkshopResult {
  enrollment: WorkshopEnrollment;
  availableSeats: number;
}

export interface DropWorkshopResult {
  droppedEnrollmentId: string;
  workshopId: string;
  availableSeats: number;
}

const WORKSHOP_COLUMNS =
  'id, title, category, instructor, schedule, location, available_seats, total_seats, credits_value, description';
const WORKSHOP_ENROLLMENT_COLUMNS = 'id, student_id, workshop_id, enrolled_at';

function mapWorkshopRow(row: WorkshopRow): Workshop {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    instructor: row.instructor,
    schedule: row.schedule,
    location: row.location,
    availableSeats: row.available_seats,
    totalSeats: row.total_seats,
    creditsValue: row.credits_value ?? undefined,
    description: row.description,
  };
}

function mapEnrollmentRow(row: WorkshopEnrollmentRow): WorkshopEnrollment {
  return {
    id: row.id,
    studentId: row.student_id,
    workshopId: row.workshop_id,
    enrolledAt: row.enrolled_at,
  };
}

function translateWorkshopRpcError(message?: string, code?: string): string {
  const normalized = (message ?? '').toLowerCase();

  if (code === 'PGRST202' || normalized.includes('could not find the function')) {
    return 'Faltan las funciones RPC de talleres en Supabase. Ejecuta la actualización de supabase/schema.sql.';
  }
  if (normalized.includes('student not found')) {
    return 'No se encontró el expediente del alumno en la base de datos.';
  }
  if (normalized.includes('student is not active')) {
    return 'Tu estatus académico debe estar activo para inscribirte a un taller.';
  }
  if (normalized.includes('workshop not found')) {
    return 'El taller seleccionado ya no está disponible.';
  }
  if (normalized.includes('no available seats')) {
    return 'Este taller se quedó sin cupos disponibles.';
  }
  if (normalized.includes('already enrolled') || code === '23505') {
    return 'Ya estás inscrito en este taller.';
  }
  if (normalized.includes('enrollment not found')) {
    return 'La inscripción a este taller ya había sido dada de baja.';
  }

  return message?.trim()
    ? `No se pudo completar la operación: ${message}`
    : 'Ocurrió un error inesperado al procesar el taller.';
}

/**
 * Fetches all workshops and the active student's workshop enrollments from Supabase,
 * splitting them into `enrolled` and `available` lists.
 */
export async function getWorkshopsOverview(studentId?: string): Promise<WorkshopsOverview> {
  const client = getSupabaseClient();

  const [workshopsResponse, enrollmentsResponse] = await Promise.all([
    client
      .from('workshops')
      .select(WORKSHOP_COLUMNS)
      .order('title', { ascending: true })
      .returns<WorkshopRow[]>(),
    studentId
      ? client
          .from('workshop_enrollments')
          .select(WORKSHOP_ENROLLMENT_COLUMNS)
          .eq('student_id', studentId)
          .order('enrolled_at', { ascending: false })
          .returns<WorkshopEnrollmentRow[]>()
      : Promise.resolve({ data: [] as WorkshopEnrollmentRow[], error: null }),
  ]);

  const workshopRows =
    unwrapSupabaseData(workshopsResponse, '[workshopsService] Error fetching workshops:') ?? [];
  const enrollmentRows =
    unwrapSupabaseData(
      enrollmentsResponse,
      '[workshopsService] Error fetching workshop enrollments:',
    ) ?? [];

  const workshops = workshopRows.map(mapWorkshopRow);
  const enrollmentByWorkshopId = new Map<string, WorkshopEnrollment>();
  for (const row of enrollmentRows) {
    enrollmentByWorkshopId.set(row.workshop_id, mapEnrollmentRow(row));
  }

  const enrolled: EnrolledWorkshopItem[] = [];
  const available: Workshop[] = [];

  for (const workshop of workshops) {
    const enrollment = enrollmentByWorkshopId.get(workshop.id);
    if (enrollment) {
      enrolled.push({ workshop, enrollment });
    } else {
      available.push(workshop);
    }
  }

  return { enrolled, available };
}

function unwrapRpcObject<T>(data: unknown): T | null {
  if (!data) {
    return null;
  }
  return (Array.isArray(data) ? (data[0] ?? null) : data) as T | null;
}

/**
 * Atomically enrolls the authenticated student into a workshop and decrements `available_seats`.
 */
export async function enrollInWorkshop(
  studentId: string,
  workshopId: string,
): Promise<EnrollWorkshopResult> {
  if (!studentId) {
    throw new Error('Debes iniciar sesión como estudiante para inscribirte a un taller.');
  }

  const client = getSupabaseClient();
  const { data, error } = await client.rpc('enroll_student_in_workshop', {
    p_student_id: studentId,
    p_workshop_id: workshopId,
  });

  if (error) {
    console.error('[workshopsService] RPC enroll_student_in_workshop failed:', error);
    throw new Error(translateWorkshopRpcError(error.message, error.code));
  }

  const row = unwrapRpcObject<EnrollWorkshopRpcRow>(data);
  if (!row) {
    throw new Error('No se recibió confirmación del servidor al inscribir el taller.');
  }

  return {
    enrollment: {
      id: row.enrollment_id,
      studentId: row.student_id,
      workshopId: row.workshop_id,
      enrolledAt: row.enrolled_at,
    },
    availableSeats: row.available_seats,
  };
}

/**
 * Atomically drops the student's enrollment from a workshop and restores +1 available seat.
 */
export async function dropWorkshopEnrollment(
  studentId: string,
  workshopId: string,
): Promise<DropWorkshopResult> {
  if (!studentId) {
    throw new Error('Debes iniciar sesión como estudiante para darte de baja de un taller.');
  }

  const client = getSupabaseClient();
  const { data, error } = await client.rpc('drop_student_workshop', {
    p_student_id: studentId,
    p_workshop_id: workshopId,
  });

  if (error) {
    console.error('[workshopsService] RPC drop_student_workshop failed:', error);
    throw new Error(translateWorkshopRpcError(error.message, error.code));
  }

  const row = unwrapRpcObject<DropWorkshopRpcRow>(data);
  if (!row) {
    throw new Error('No se recibió confirmación del servidor al dar de baja el taller.');
  }

  return {
    droppedEnrollmentId: row.dropped_enrollment_id,
    workshopId: row.workshop_id,
    availableSeats: row.available_seats,
  };
}
