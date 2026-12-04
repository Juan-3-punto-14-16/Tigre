export interface CareerCurriculumConfig {
  /** Normalized key without accents or degree prefix (uppercase), e.g. 'INFORMATICA' */
  key: string;
  /** Human-readable career name shown in the page header and alt text */
  displayName: string;
  /** Path to the curriculum image inside `public/` (e.g. '/images/malla-info.svg') */
  imageSrc: string;
  /** Alternative career strings that should resolve to this entry */
  aliases?: string[];
}

/**
 * Maps each career to its curriculum map image.
 * To add or replace a career's image:
 * 1. Place the image file inside `Tigre/public/images/` (SVG, PNG, JPG, or WebP).
 * 2. Update `imageSrc` below (or add a new entry to `CAREER_CURRICULUM_CATALOG`).
 */
export const CAREER_CURRICULUM_CATALOG: CareerCurriculumConfig[] = [
  {
    key: 'INFORMATICA',
    displayName: 'Ingeniería Informática',
    imageSrc: '/images/malla-info.svg',
    aliases: ['INNI', 'INGENIERIA INFORMATICA'],
  },
  {
    key: 'COMPUTACION',
    displayName: 'Ingeniería en Computación',
    imageSrc: '/images/malla-computacion.svg',
    aliases: ['ICOM', 'INGENIERIA EN COMPUTACION'],
  },
  {
    key: 'BIOMEDICA',
    displayName: 'Ingeniería Biomédica',
    imageSrc: '/images/malla-biomedica.svg',
    aliases: ['IBIO', 'INGENIERIA BIOMEDICA'],
  },
  {
    key: 'ROBOTICA',
    displayName: 'Ingeniería en Robótica',
    imageSrc: '/images/malla-robotica.svg',
    aliases: ['IROB', 'INGENIERIA EN ROBOTICA'],
  },
  {
    key: 'INDUSTRIAL',
    displayName: 'Ingeniería Industrial',
    imageSrc: '/images/malla-industrial.svg',
    aliases: ['IIND', 'INGENIERIA INDUSTRIAL'],
  },
  {
    key: 'CIVIL',
    displayName: 'Ingeniería Civil',
    imageSrc: '/images/malla-civil.svg',
    aliases: ['ICIV', 'INGENIERIA CIVIL'],
  },
  {
    key: 'MECANICA ELECTRICA',
    displayName: 'Ingeniería Mecánica Eléctrica',
    imageSrc: '/images/malla-mecanica-electrica.svg',
    aliases: ['IMEC', 'INGENIERIA MECANICA ELECTRICA'],
  },
  {
    key: 'QUIMICA',
    displayName: 'Ingeniería Química',
    imageSrc: '/images/malla-quimica.svg',
    aliases: ['IQUI', 'INGENIERIA QUIMICA'],
  },
  {
    key: 'ELECTRONICA',
    displayName: 'Ingeniería en Comunicaciones y Electrónica',
    imageSrc: '/images/malla-electronica.svg',
    aliases: ['COMUNICACIONES Y ELECTRONICA', 'ICEL'],
  },
  {
    key: 'FISICA',
    displayName: 'Licenciatura en Física',
    imageSrc: '/images/malla-fisica.svg',
    aliases: ['LFIS'],
  },
  {
    key: 'MATEMATICAS',
    displayName: 'Licenciatura en Matemáticas',
    imageSrc: '/images/malla-matematicas.svg',
    aliases: ['LMAT'],
  },
];

const DEGREE_PREFIX_REGEX = /^(INGENIERIA EN |INGENIERIA |LICENCIATURA EN |LICENCIATURA )/;

function normalizeCareerName(rawCareer: string): string {
  return rawCareer
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ');
}

function stripDegreePrefix(normalizedCareer: string): string {
  return normalizedCareer.replace(DEGREE_PREFIX_REGEX, '').trim();
}

function toCareerSlug(normalizedCareer: string): string {
  return normalizedCareer
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface ResolvedCurriculum {
  displayName: string;
  imageSrc: string;
  isConfigured: boolean;
}

/**
 * Resolves the curriculum image and display title for the student's `career`.
 * Matches exact normalized keys, degree-prefix-stripped keys, and configured aliases;
 * otherwise builds a deterministic placeholder path `/images/malla-<slug>.svg`.
 */
export function resolveCurriculumForCareer(career?: string | null): ResolvedCurriculum {
  const trimmed = career?.trim() ?? '';
  if (!trimmed) {
    const fallback = CAREER_CURRICULUM_CATALOG[0];
    return {
      displayName: fallback.displayName,
      imageSrc: fallback.imageSrc,
      isConfigured: true,
    };
  }

  const normalized = normalizeCareerName(trimmed);
  const stripped = stripDegreePrefix(normalized);

  const match = CAREER_CURRICULUM_CATALOG.find((entry) => {
    if (entry.key === normalized || entry.key === stripped) {
      return true;
    }
    return (entry.aliases ?? []).some((alias) => {
      const normalizedAlias = normalizeCareerName(alias);
      return normalizedAlias === normalized || normalizedAlias === stripped;
    });
  });

  if (match) {
    return {
      displayName: match.displayName,
      imageSrc: match.imageSrc,
      isConfigured: true,
    };
  }

  const slug = toCareerSlug(stripped || normalized) || 'carrera';
  return {
    displayName: trimmed,
    imageSrc: `/images/malla-${slug}.svg`,
    isConfigured: false,
  };
}
