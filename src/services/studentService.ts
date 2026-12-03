import type { AcademicStatus, Student } from '../types';
import { getSupabaseClient, unwrapSupabaseData } from './supabaseHelpers';

interface StudentRow {
  id: string;
  student_code: string;
  full_name: string;
  email: string;
  career: string;
  campus: string;
  semester: number;
  gpa: number | string;
  credits_earned: number;
  total_credits: number;
  status: AcademicStatus;
  avatar_url: string | null;
}

const STUDENT_COLUMNS =
  'id, student_code, full_name, email, career, campus, semester, gpa, credits_earned, total_credits, status, avatar_url';

function mapStudentRow(row: StudentRow): Student {
  return {
    id: row.id,
    studentCode: row.student_code,
    fullName: row.full_name,
    email: row.email,
    career: row.career,
    campus: row.campus,
    semester: row.semester,
    gpa: Number(row.gpa),
    creditsEarned: row.credits_earned,
    totalCredits: row.total_credits,
    status: row.status,
    avatarUrl: row.avatar_url ?? undefined,
  };
}

/**
 * Authenticates a student in Supabase by verifying both student_code and password.
 */
export async function authenticateStudent(
  studentCode: string,
  password: string,
): Promise<Student | null> {
  const client = getSupabaseClient('Supabase client is not configured.');
  const normalizedCode = String(studentCode).trim();
  const rawPassword = String(password ?? '');

  if (!normalizedCode || !rawPassword) {
    return null;
  }

  const response = await client
    .from('students')
    .select(STUDENT_COLUMNS)
    .eq('student_code', normalizedCode)
    .eq('password', rawPassword)
    .maybeSingle<StudentRow>();

  const data = unwrapSupabaseData(response, '[Supabase] Error authenticating student:');
  return data ? mapStudentRow(data) : null;
}
