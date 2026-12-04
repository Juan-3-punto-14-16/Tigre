import type { SupabaseClient } from '@supabase/supabase-js';
import type { Professor } from '../types';
import { supabase } from './supabaseClient';

export const CURRENT_CYCLE = '2026-B';

export const PROFESSOR_COLUMNS =
  'id, full_name, department, email, average_rating, total_reviews, subjects_taught';

export interface ProfessorDbRow {
  id: string;
  full_name: string;
  department: string;
  email: string | null;
  average_rating: number | string;
  total_reviews: number;
  subjects_taught: string[] | null;
}

/**
 * Returns the configured Supabase client or throws a descriptive error when missing.
 */
export function getSupabaseClient(
  missingConfigMessage = 'Supabase no está configurado. Verifica las variables en .env.local.',
): SupabaseClient {
  if (!supabase) {
    throw new Error(missingConfigMessage);
  }
  return supabase;
}

/**
 * Normalizes a PostgREST joined relation (object, single-element array, or null) to one record.
 */
export function firstRelation<T>(relation: T | T[] | null | undefined): T | null {
  return Array.isArray(relation) ? (relation[0] ?? null) : (relation ?? null);
}

/**
 * Logs and rethrows any Supabase query error; otherwise returns the response data.
 */
export function unwrapSupabaseData<T>(
  response: { data: T | null; error: unknown },
  logPrefix: string,
): T | null {
  if (response.error) {
    console.error(logPrefix, response.error);
    throw response.error;
  }
  return response.data;
}

/**
 * Maps a raw `professors` table row into the domain `Professor` model.
 */
export function toProfessor(row: ProfessorDbRow): Professor {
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

/**
 * Comparator that orders academic cycle codes descending (newest first).
 */
export function compareCyclesDesc(a: string, b: string): number {
  return b.localeCompare(a, 'es');
}

/**
 * Retrieves an existing entry from a Map or initializes and stores a new one.
 */
export function getOrCreateMapEntry<K, V>(map: Map<K, V>, key: K, create: () => V): V {
  const existing = map.get(key);
  if (existing !== undefined) {
    return existing;
  }
  const created = create();
  map.set(key, created);
  return created;
}

/**
 * Inserts a value into a `Set` stored under `key` inside `map`.
 */
export function addValueToSetMap<K, V>(map: Map<K, Set<V>>, key: K, value: V): void {
  getOrCreateMapEntry(map, key, () => new Set<V>()).add(value);
}
