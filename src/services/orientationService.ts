import type { CampusLocation } from '../types';
import { supabase } from './supabaseClient';

interface CareerCoordinationJoin {
  career: string | null;
}

interface CampusLocationRow {
  id: string;
  campus: string;
  name: string;
  building_code: string;
  category: CampusLocation['category'];
  description: string;
  floor: string | null;
  coordinates: { x?: number | string; y?: number | string } | null;
  career_coordinations: CareerCoordinationJoin | CareerCoordinationJoin[] | null;
}

const CAMPUS_LOCATION_COLUMNS =
  'id, campus, name, building_code, category, description, floor, coordinates, career_coordinations(career)';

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

/**
 * Extracts career from a 1:1 PostgREST relation (returned as either an object or an array).
 */
function extractCoordinationCareer(
  relation: CampusLocationRow['career_coordinations'],
): string | null {
  if (!relation) {
    return null;
  }

  const record = Array.isArray(relation) ? relation[0] : relation;
  const careerValue = record?.career?.trim();
  return careerValue ? careerValue : null;
}

function isMatchingCareer(
  coordinationCareer: string | null,
  studentCareer: string,
): boolean {
  if (coordinationCareer === null) {
    return true;
  }

  const normalizedStudent = normalizeText(studentCareer);
  if (!normalizedStudent) {
    return false;
  }

  const normalizedLocation = normalizeText(coordinationCareer);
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
    name: row.name,
    buildingCode: row.building_code,
    category: row.category,
    description: row.description,
    floor: row.floor ?? undefined,
    coordinates: parseCoordinates(row.coordinates),
  };
}

/**
 * Fetches general campus spaces (career_coordinations absent) plus the specific career
 * coordination matching the authenticated student's career (case- and accent-insensitive).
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

  const matchingRows = (data ?? [])
    .map((row) => ({
      row,
      coordinationCareer: extractCoordinationCareer(row.career_coordinations),
    }))
    .filter(({ coordinationCareer }) => isMatchingCareer(coordinationCareer, career));

  // Place the student's matching career coordination first, followed by general spaces
  matchingRows.sort((a, b) => {
    const aIsCoord = a.coordinationCareer !== null;
    const bIsCoord = b.coordinationCareer !== null;
    if (aIsCoord !== bIsCoord) {
      return aIsCoord ? -1 : 1;
    }
    return a.row.name.localeCompare(b.row.name, 'es');
  });

  return matchingRows.map(({ row }) => mapCampusLocationRow(row));
}
