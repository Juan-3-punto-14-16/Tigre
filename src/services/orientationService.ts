import type { CampusLocation } from '../types';
import { supabase } from './supabaseClient';

interface CampusLocationRow {
  id: string;
  campus: string;
  career: string | null;
  name: string;
  building_code: string;
  category: CampusLocation['category'];
  description: string;
  floor: string | null;
  coordinates: { x?: number | string; y?: number | string } | null;
}

const CAMPUS_LOCATION_COLUMNS =
  'id, campus, career, name, building_code, category, description, floor, coordinates';

const DEGREE_PREFIX_REGEX = /^(ingenieria en |ingenieria |licenciatura en |licenciatura )/;

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase no está configurado. Verifica las variables en .env.local.');
  }
  return supabase;
}

/**
 * Normalizes text by trimming, removing diacritics/accents, and converting to lowercase.
 */
function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function stripDegreePrefix(normalizedValue: string): string {
  return normalizedValue.replace(DEGREE_PREFIX_REGEX, '').trim();
}

function isMatchingCareer(locationCareer: string | null, studentCareer: string): boolean {
  if (!locationCareer || !locationCareer.trim()) {
    return true;
  }

  const normalizedStudent = normalizeText(studentCareer);
  if (!normalizedStudent) {
    return false;
  }

  const normalizedLocation = normalizeText(locationCareer);
  if (normalizedLocation === normalizedStudent) {
    return true;
  }

  return stripDegreePrefix(normalizedLocation) === stripDegreePrefix(normalizedStudent);
}

function parseCoordinates(
  raw: CampusLocationRow['coordinates'],
): CampusLocation['coordinates'] {
  if (!raw || typeof raw !== 'object') {
    return undefined;
  }

  const x = Number(raw.x);
  const y = Number(raw.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return undefined;
  }

  return { x, y };
}

function mapCampusLocationRow(row: CampusLocationRow): CampusLocation {
  return {
    id: row.id,
    campus: row.campus,
    career: row.career ?? null,
    name: row.name,
    buildingCode: row.building_code,
    category: row.category,
    description: row.description,
    floor: row.floor ?? undefined,
    coordinates: parseCoordinates(row.coordinates),
  };
}

/**
 * Fetches general buildings for the specified campus plus the career coordination
 * matching the authenticated student's career (case- and accent-insensitive).
 */
export async function getCampusLocations(
  campus: string,
  career: string,
): Promise<CampusLocation[]> {
  const targetCampus = campus.trim() || 'CUCEI';
  const client = requireSupabase();

  const { data, error } = await client
    .from('campus_locations')
    .select(CAMPUS_LOCATION_COLUMNS)
    .ilike('campus', targetCampus)
    .order('name', { ascending: true })
    .returns<CampusLocationRow[]>();

  if (error) {
    console.error('[orientationService] Error fetching campus_locations:', error);
    throw error;
  }

  const filtered = (data ?? [])
    .filter((row) => isMatchingCareer(row.career, career))
    .map(mapCampusLocationRow);

  // Place the student's specific career coordination first, followed by general buildings
  return filtered.sort((a, b) => {
    const aHasCareer = Boolean(a.career);
    const bHasCareer = Boolean(b.career);
    if (aHasCareer !== bHasCareer) {
      return aHasCareer ? -1 : 1;
    }
    return a.name.localeCompare(b.name, 'es');
  });
}
