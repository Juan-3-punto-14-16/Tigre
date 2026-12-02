import type { AcademicStatus, Student } from '../types';
import { supabase } from './supabaseClient';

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
 * Fetches a student record from Supabase by their institutional student_code.
 */
export async function findStudentByCode(studentCode: string): Promise<Student | null> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const normalizedCode = String(studentCode).trim();

  const { data, error } = await supabase
    .from('students')
    .select(
      'id, student_code, full_name, email, career, campus, semester, gpa, credits_earned, total_credits, status, avatar_url',
    )
    .eq('student_code', normalizedCode)
    .maybeSingle<StudentRow>();

  if (error) {
    console.error('[Supabase] Error querying students by student_code:', error);
    throw error;
  }

  if (!data) {
    console.warn(
      `[Supabase] La consulta a "students" con student_code="${normalizedCode}" devolvió null. Verifica que el registro exista y que RLS no esté bloqueando la lectura.`,
    );
    return null;
  }

  return mapStudentRow(data);
}
