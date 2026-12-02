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

  const { data, error } = await supabase
    .from('students')
    .select(
      'id, student_code, full_name, email, career, campus, semester, gpa, credits_earned, total_credits, status, avatar_url',
    )
    .eq('student_code', studentCode)
    .maybeSingle<StudentRow>();

  if (error) {
    throw new Error(error.message);
  }

  return data ? mapStudentRow(data) : null;
}
