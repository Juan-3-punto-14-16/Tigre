import {
  BookOpen,
  Briefcase,
  Building2,
  Compass,
  FlaskConical,
  GraduationCap,
  Loader2,
  Mic,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ZmgCentersMap } from '../components/ZmgCentersMap';
import { useAuth } from '../context/useAuth';
import { getCampusLocations } from '../services/orientationService';
import type { CampusLocation } from '../types';

const LOCATION_CATEGORY_LABELS: Record<CampusLocation['category'], string> = {
  building: 'Edificio',
  coordination: 'Coordinación',
  service: 'Servicio Escolar',
  laboratory: 'Tecnología / Laboratorio',
  auditorium: 'Auditorio',
  library: 'Biblioteca',
};

const LOCATION_CATEGORY_ICONS: Record<CampusLocation['category'], LucideIcon> = {
  building: Building2,
  coordination: GraduationCap,
  service: Briefcase,
  laboratory: FlaskConical,
  auditorium: Mic,
  library: BookOpen,
};

const CAMPUS_PERIMETER_STREETS: Record<string, string> = {
  CUCEI: 'Blvd. Marcelino García Barragán',
  CUCEA: 'Periférico Norte / Av. Parres Arias',
  CUTONALA: 'Nuevo Periférico Oriente',
  CUCS: 'Calle Sierra Mojada',
};

function getPerimeterStreet(campus: string): string {
  const normalized = campus
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();

  return CAMPUS_PERIMETER_STREETS[normalized] ?? `Acceso principal — ${campus}`;
}

export function OrientationPage() {
  const { student } = useAuth();
  const studentCampus = student?.campus?.trim() || 'CUCEI';
  const studentCareer = student?.career?.trim() || '';

  const [locations, setLocations] = useState<CampusLocation[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getCampusLocations(studentCampus, studentCareer)
      .then((rows) => {
        if (!cancelled) {
          setLocations(rows);
          setErrorMessage(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMessage(
            `No se pudieron cargar las ubicaciones de ${studentCampus} desde Supabase.`,
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [studentCampus, studentCareer, reloadToken]);

  const handleRetry = () => {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadToken((count) => count + 1);
  };

  const activeBuilding =
    locations.find((loc) => loc.id === selectedBuildingId) ?? locations[0] ?? null;

  const perimeterStreet = getPerimeterStreet(studentCampus);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#F59E0B]" />
            <h1 className="text-xl sm:text-2xl font-black text-gray-950">
              Módulo de orientación
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Directorio de edificios y oficinas clave dentro de{' '}
            <span className="font-bold text-amber-900">{studentCampus}</span> junto con el
            mapa interactivo de la Red Universitaria UdeG.
          </p>
        </div>

        <span className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-200 text-xs font-extrabold self-start sm:self-center">
          Campus: {studentCampus}
          {studentCareer ? ` · ${studentCareer}` : ''}
        </span>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-xs sm:text-sm font-semibold text-red-800">{errorMessage}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold transition cursor-pointer self-start sm:self-center"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Section 1: Dynamic Campus Directory + Quick Blueprint */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-amber-200 p-10 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-7 h-7 text-[#F59E0B] animate-spin" />
          <p className="text-sm font-bold text-gray-700">
            Consultando edificios de {studentCampus}...
          </p>
        </div>
      ) : locations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center space-y-2">
          <p className="text-sm font-extrabold text-gray-900">
            No se encontraron ubicaciones registradas para {studentCampus}.
          </p>
          <p className="text-xs text-gray-600">
            Verifica que la tabla <code className="font-mono">campus_locations</code> tenga
            registros cargados para tu centro universitario.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Directory Cards */}
          <section className="lg:col-span-7 space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold text-gray-950">
              Directorio de ubicaciones en {studentCampus}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {locations.map((location) => {
                const isSelected = location.id === activeBuilding?.id;
                const CategoryIcon = LOCATION_CATEGORY_ICONS[location.category];
                return (
                  <button
                    key={location.id}
                    type="button"
                    onClick={() => setSelectedBuildingId(location.id)}
                    className={`text-left rounded-2xl p-4 border transition cursor-pointer flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'bg-amber-100 border-[#F59E0B] ring-2 ring-[#F59E0B]/40 shadow-sm'
                        : 'bg-white border-amber-200 hover:bg-amber-50/70'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#F59E0B] text-gray-950">
                          {location.buildingCode}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                            location.category === 'coordination'
                              ? 'px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-950'
                              : 'text-amber-900'
                          }`}
                        >
                          <CategoryIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{LOCATION_CATEGORY_LABELS[location.category]}</span>
                        </span>
                      </div>
                      <h3 className="text-sm font-black text-gray-950 leading-snug">
                        {location.name}
                      </h3>
                      <p className="text-xs text-gray-600 leading-relaxed">
                        {location.description}
                      </p>
                    </div>

                    {location.floor && (
                      <p className="text-[11px] font-bold text-amber-800 flex items-center gap-1 pt-1">
                        <Building2 className="w-3.5 h-3.5" />
                        <span>Ubicación: {location.floor}</span>
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Interactive Campus Quick Blueprint + Active Location Card */}
          <aside className="lg:col-span-5 bg-white rounded-2xl border border-amber-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-black text-gray-950">
                Croquis rápido — {studentCampus}
              </h2>
              {activeBuilding && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-900">
                  {activeBuilding.buildingCode}
                </span>
              )}
            </div>

            <div className="relative w-full aspect-[4/3] rounded-2xl bg-gradient-to-br from-amber-50 to-[#FEF3C7] border border-amber-300 overflow-hidden">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* Campus Perimeter Street & Internal Paths */}
                <path
                  d="M5 12 L95 12"
                  stroke="#D97706"
                  strokeWidth="2.5"
                  strokeDasharray="3 2"
                />
                <text
                  x="50"
                  y="9"
                  textAnchor="middle"
                  fontSize="3.4"
                  fontWeight="700"
                  fill="#92400E"
                >
                  {perimeterStreet}
                </text>
                <path
                  d="M22 25 L76 25 L76 68 L22 68 Z"
                  fill="none"
                  stroke="#FCD34D"
                  strokeWidth="1.5"
                />
                <path d="M50 15 L50 85" stroke="#FDE68A" strokeWidth="2" />
                <path d="M15 45 L88 45" stroke="#FDE68A" strokeWidth="2" />

                {locations.map((loc) => {
                  if (!loc.coordinates) return null;
                  const isSelected = loc.id === activeBuilding?.id;
                  const labelParts = loc.buildingCode.split(' ');
                  const shortCode = `${labelParts[0]} ${labelParts[1] ?? ''}`.trim();
                  const labelY = loc.coordinates.y < 22 ? loc.coordinates.y + 8.5 : loc.coordinates.y - 6;

                  return (
                    <g
                      key={loc.id}
                      onClick={() => setSelectedBuildingId(loc.id)}
                      className="cursor-pointer"
                    >
                      <title>{`${loc.buildingCode} — ${loc.name}`}</title>
                      <circle
                        cx={loc.coordinates.x}
                        cy={loc.coordinates.y}
                        r={isSelected ? 5.2 : 3.8}
                        fill={isSelected ? '#B45309' : '#F59E0B'}
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <text
                        x={loc.coordinates.x}
                        y={labelY}
                        textAnchor="middle"
                        fontSize="3.3"
                        fontWeight="800"
                        fill="#1F2937"
                      >
                        {shortCode}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {activeBuilding && (
              <div className="bg-amber-50 rounded-xl p-3.5 border border-amber-200 space-y-1">
                <p className="text-xs font-extrabold text-amber-900">
                  {activeBuilding.buildingCode}
                  {activeBuilding.floor ? ` · ${activeBuilding.floor}` : ''}
                </p>
                <p className="text-sm font-black text-gray-950">{activeBuilding.name}</p>
                <p className="text-xs text-gray-700 leading-relaxed">
                  {activeBuilding.description}
                </p>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Section 2: Interactive ZMG Vector Map of UdeG University Centers */}
      <ZmgCentersMap studentCampus={studentCampus} />
    </div>
  );
}
