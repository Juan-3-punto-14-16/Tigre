import type { Debt, DebtStatus } from '../types';
import { supabase } from './supabaseClient';

interface DebtRow {
  id: string;
  student_id: string;
  concept: string;
  category: Debt['category'];
  amount: number | string;
  currency: string;
  due_date: string;
  status: DebtStatus;
  reference_code: string | null;
}

export interface StudentDebtsSummary {
  all: Debt[];
  pending: Debt[];
  overdue: Debt[];
  active: Debt[];
  paid: Debt[];
  totalPendingAmount: number;
}

const DEBT_COLUMNS =
  'id, student_id, concept, category, amount, currency, due_date, status, reference_code';

const ACTIVE_DEBT_STATUSES: DebtStatus[] = ['pending', 'overdue'];

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase no está configurado. Verifica las variables en .env.local.');
  }
  return supabase;
}

function mapDebtRow(row: DebtRow): Debt {
  return {
    id: row.id,
    studentId: row.student_id,
    concept: row.concept,
    category: row.category,
    amount: Number(row.amount),
    currency: row.currency,
    dueDate: row.due_date,
    status: row.status,
    referenceCode: row.reference_code ?? undefined,
  };
}

/**
 * Splits a list of student debts into pending, overdue, active, and paid groups.
 */
export function groupDebtsByStatus(debts: Debt[]): StudentDebtsSummary {
  const pending = debts.filter((debt) => debt.status === 'pending');
  const overdue = debts.filter((debt) => debt.status === 'overdue');
  const active = [...pending, ...overdue];
  const paid = debts.filter((debt) => debt.status === 'paid');
  const totalPendingAmount = active.reduce((sum, debt) => sum + debt.amount, 0);

  return {
    all: debts,
    pending,
    overdue,
    active,
    paid,
    totalPendingAmount,
  };
}

/**
 * Fetches all debts for the authenticated student, grouped by pending/overdue vs paid.
 */
export async function getStudentDebts(studentId: string): Promise<StudentDebtsSummary> {
  if (!studentId) {
    return groupDebtsByStatus([]);
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('debts')
    .select(DEBT_COLUMNS)
    .eq('student_id', studentId)
    .order('due_date', { ascending: true })
    .returns<DebtRow[]>();

  if (error) {
    console.error('[debtsService] Error fetching student debts:', error);
    throw error;
  }

  return groupDebtsByStatus((data ?? []).map(mapDebtRow));
}

/**
 * Returns true if the student has at least one pending or overdue debt.
 */
export async function hasActiveDebts(studentId: string): Promise<boolean> {
  if (!studentId) {
    return false;
  }

  const client = requireSupabase();
  const { count, error } = await client
    .from('debts')
    .select('id', { count: 'exact', head: true })
    .eq('student_id', studentId)
    .in('status', ACTIVE_DEBT_STATUSES);

  if (error) {
    console.error('[debtsService] Error checking active debts:', error);
    throw error;
  }

  return (count ?? 0) > 0;
}

/**
 * Marks a debt as paid in Supabase and returns the updated Debt record.
 */
export async function payDebt(debtId: string): Promise<Debt> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('debts')
    .update({ status: 'paid' })
    .eq('id', debtId)
    .select(DEBT_COLUMNS)
    .single<DebtRow>();

  if (error) {
    console.error('[debtsService] Error registering debt payment:', error);
    throw error;
  }

  return mapDebtRow(data);
}
