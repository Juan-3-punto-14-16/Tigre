import { MapPin, Navigation } from 'lucide-react';
import { useState } from 'react';
import { mockUdgCenters, type UdgCenterLocation } from '../data/mockData';

interface ZmgCentersMapProps {
  studentCampus: string;
}

interface SvgPoint {
  x: number;
  y: number;
  labelDy?: number;
}

const ZMG_CENTER_COORDINATES: Record<string, SvgPoint> = {
  CUCBA: { x: 84, y: 178, labelDy: -13 },
  CUCEA: { x: 236, y: 82, labelDy: -13 },
  CUCSH: { x: 292, y: 134, labelDy: -13 },
  CUAAD: { x: 406, y: 78, labelDy: -13 },
  CUCS: { x: 374, y: 178, labelDy: -13 },
  CUCEI: { x: 418, y: 246, labelDy: -13 },
  CUTONALA: { x: 552, y: 294, labelDy: 19 },
  CUTLAJOMULCO: { x: 248, y: 396, labelDy: 19 },
};

function normalizeCampusKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

function findCenterByCampus(campus: string): UdgCenterLocation {
  const normalizedTarget = normalizeCampusKey(campus || 'CUCEI');
  return (
    mockUdgCenters.find(
      (center) => normalizeCampusKey(center.acronym) === normalizedTarget,
    ) ?? mockUdgCenters[0]
  );
}

export function ZmgCentersMap({ studentCampus }: ZmgCentersMapProps) {
  const [manualSelectedId, setManualSelectedId] = useState<string | null>(null);

  const studentCenter = findCenterByCampus(studentCampus);
  const selectedCenter =
    (manualSelectedId
      ? mockUdgCenters.find((center) => center.id === manualSelectedId)
      : null) ?? studentCenter;

  const isCurrentCampus =
    normalizeCampusKey(selectedCenter.acronym) ===
    normalizeCampusKey(studentCenter.acronym);

  return (
    <section className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-black text-gray-950 flex items-center gap-2">
            <Navigation className="w-5 h-5 text-[#F59E0B]" />
            <span>Mapa interactivo de Centros Universitarios UdeG (ZMG)</span>
          </h2>
          <p className="text-xs text-gray-600 mt-0.5">
            Ubicación geográfica de los centros universitarios respecto a las vialidades
            principales del Área Metropolitana de Guadalajara.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Minimalist Vector SVG Map of ZMG */}
        <div className="lg:col-span-7 relative rounded-2xl border border-amber-300 bg-[#FEF3C7]/60 p-2.5 sm:p-3 overflow-hidden">
          <svg
            viewBox="0 0 640 460"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Mapa vectorial minimalista de la Zona Metropolitana de Guadalajara con los Centros Universitarios de la UdeG"
          >
            {/* Soft background canvas */}
            <rect x="0" y="0" width="640" height="460" rx="14" fill="#FFFBEB" />

            {/* Simplified AMG Municipality Silhouettes */}
            <g stroke="#F59E0B" strokeOpacity="0.45" strokeWidth="1.5" strokeLinejoin="round">
              {/* Zapopan (West / Northwest) */}
              <path
                d="M 28,28 L 280,22 L 325,95 L 300,175 L 270,228 L 245,285 L 175,305 L 40,265 Z"
                fill="#FEF3C7"
              />
              {/* Guadalajara (Center / Northeast / Southeast) */}
              <path
                d="M 280,22 L 420,28 L 462,110 L 445,215 L 420,265 L 340,275 L 270,228 L 300,175 L 325,95 Z"
                fill="#FDE68A"
                fillOpacity="0.58"
              />
              {/* Tlaquepaque (South-Center) */}
              <path
                d="M 270,228 L 340,275 L 420,265 L 440,320 L 395,356 L 260,348 L 245,285 Z"
                fill="#FEF3C7"
              />
              {/* Tonalá (East) */}
              <path
                d="M 445,215 L 598,195 L 614,328 L 495,365 L 440,320 L 420,265 Z"
                fill="#FDE68A"
                fillOpacity="0.45"
              />
              {/* Tlajomulco (South) */}
              <path
                d="M 40,265 L 175,305 L 245,285 L 260,348 L 395,356 L 445,428 L 95,436 Z"
                fill="#FEF3C7"
                fillOpacity="0.85"
              />
            </g>

            {/* Subtle Municipality Labels */}
            <g
              fill="#92400E"
              fillOpacity="0.55"
              fontSize="11"
              fontWeight="800"
              letterSpacing="1.6"
              textAnchor="middle"
            >
              <text x="148" y="128">ZAPOPAN</text>
              <text x="348" y="154">GUADALAJARA</text>
              <text x="336" y="308">TLAQUEPAQUE</text>
              <text x="536" y="232">TONALÁ</text>
              <text x="196" y="380">TLAJOMULCO</text>
            </g>

            {/* Major Reference Avenues */}
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {/* Periférico Ring */}
              <path
                d="M 145,215 C 145,108 210,72 315,72 C 425,72 475,112 480,210 C 485,302 428,332 320,332 C 215,332 145,295 145,215 Z"
                stroke="#D97706"
                strokeWidth="3"
                strokeDasharray="6 4"
                strokeOpacity="0.75"
              />
              {/* Nuevo Periférico Oriente toward CUTonalá */}
              <path
                d="M 468,248 Q 522,268 564,312"
                stroke="#D97706"
                strokeWidth="2.4"
                strokeDasharray="5 4"
                strokeOpacity="0.7"
              />
              {/* Av. Vallarta */}
              <path
                d="M 35,208 Q 168,205 332,196"
                stroke="#F59E0B"
                strokeWidth="3"
              />
              {/* Av. López Mateos */}
              <path
                d="M 192,430 Q 222,332 262,235 L 294,182"
                stroke="#F59E0B"
                strokeWidth="3"
              />
              {/* Calzada Independencia */}
              <path
                d="M 336,292 L 368,176 L 404,70"
                stroke="#F59E0B"
                strokeWidth="3"
              />
              {/* Blvd. Marcelino García Barragán / Av. Revolución */}
              <path
                d="M 332,208 L 415,245 L 468,266"
                stroke="#D97706"
                strokeWidth="3.2"
              />
              {/* Carretera a Tonalá */}
              <path
                d="M 468,266 Q 520,276 584,284"
                stroke="#F59E0B"
                strokeWidth="2.8"
              />
            </g>

            {/* Avenue Labels with clean warm halo for legibility */}
            <g
              fontSize="9"
              fontWeight="700"
              fill="#78350F"
              stroke="#FFFBEB"
              strokeWidth="3"
              paintOrder="stroke"
            >
              <text x="164" y="96" textAnchor="middle">
                Periférico
              </text>
              <text x="320" y="346" textAnchor="middle">
                Periférico Sur
              </text>
              <text x="112" y="199" textAnchor="middle">
                Av. Vallarta
              </text>
              <text x="160" y="336" textAnchor="middle">
                Av. López Mateos
              </text>
              <text x="394" y="128" textAnchor="start">
                Calz. Independencia
              </text>
              <text x="382" y="218" textAnchor="middle">
                Blvd. M. García Barragán / Av. Revolución
              </text>
              <text x="536" y="264" textAnchor="middle">
                Carretera a Tonalá
              </text>
            </g>

            {/* Interactive University Center Pins */}
            {mockUdgCenters.map((center) => {
              const point = ZMG_CENTER_COORDINATES[normalizeCampusKey(center.acronym)] ?? {
                x: center.x * 6.4,
                y: center.y * 4.6,
                labelDy: -13,
              };
              const isSelected = center.id === selectedCenter.id;
              const isStudentHome =
                normalizeCampusKey(center.acronym) ===
                normalizeCampusKey(studentCenter.acronym);

              return (
                <g
                  key={center.id}
                  onClick={() => setManualSelectedId(center.id)}
                  className="cursor-pointer"
                >
                  <title>{`${center.acronym} — ${center.fullName}`}</title>

                  {isStudentHome && (
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r="14"
                      fill="#F59E0B"
                      fillOpacity="0.26"
                      stroke="#D97706"
                      strokeOpacity="0.45"
                      strokeWidth="1.2"
                    />
                  )}

                  {isSelected && (
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r="11"
                      fill="none"
                      stroke="#1F2937"
                      strokeWidth="1.8"
                    />
                  )}

                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={isSelected ? 7.5 : 6}
                    fill={
                      isSelected
                        ? '#1F2937'
                        : isStudentHome
                          ? '#D97706'
                          : '#F59E0B'
                    }
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />

                  <text
                    x={point.x}
                    y={point.y + (point.labelDy ?? -13)}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="900"
                    fill={isSelected ? '#1F2937' : '#78350F'}
                    stroke="#FFFBEB"
                    strokeWidth="3.2"
                    paintOrder="stroke"
                  >
                    {center.acronym}
                  </text>
                </g>
              );
            })}

            {/* Minimal Legend */}
            <g transform="translate(18, 16)">
              <rect
                x="0"
                y="0"
                width="174"
                height="46"
                rx="8"
                fill="#FFFFFF"
                fillOpacity="0.9"
                stroke="#FDE68A"
                strokeWidth="1.2"
              />
              <circle cx="14" cy="15" r="5" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.5" />
              <text x="25" y="18.5" fontSize="9" fontWeight="700" fill="#1F2937">
                Tu campus ({studentCenter.acronym})
              </text>
              <circle cx="14" cy="33" r="5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.5" />
              <text x="25" y="36.5" fontSize="9" fontWeight="700" fill="#1F2937">
                Otro centro universitario
              </text>
            </g>
          </svg>
        </div>

        {/* Selected Center Info + Quick Selector Pills */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-amber-50 rounded-2xl border border-amber-300 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-[#F59E0B] text-gray-950 text-xs font-black">
                {selectedCenter.acronym}
              </span>
              {isCurrentCampus ? (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold">
                  Tu campus actual
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-extrabold">
                  Otro centro universitario
                </span>
              )}
            </div>
            <h3 className="text-base font-black text-gray-950">
              {selectedCenter.fullName}
            </h3>
            <p className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                {selectedCenter.address} · {selectedCenter.area}
              </span>
            </p>
            <p className="text-xs text-gray-600 pt-1">
              <span className="font-bold text-gray-800">Enfoque académico:</span>{' '}
              {selectedCenter.focus}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {mockUdgCenters.map((center) => (
              <button
                key={center.id}
                type="button"
                onClick={() => setManualSelectedId(center.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  selectedCenter.id === center.id
                    ? 'bg-gray-900 text-white'
                    : 'bg-amber-100/70 hover:bg-amber-200 text-amber-950'
                }`}
              >
                {center.acronym}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
