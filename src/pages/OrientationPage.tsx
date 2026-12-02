import { Building2, Compass, MapPin, Navigation } from 'lucide-react';
import { useState } from 'react';
import {
  mockCampusLocations,
  mockUdgCenters,
  type UdgCenterLocation,
} from '../data/mockData';
import type { CampusLocation } from '../types';

const LOCATION_CATEGORY_LABELS: Record<CampusLocation['category'], string> = {
  building: 'Coordinación / Edificio',
  service: 'Servicio Escolar',
  laboratory: 'Tecnología / Laboratorio',
  auditorium: 'Auditorio',
  library: 'Biblioteca',
};

export function OrientationPage() {
  const [selectedBuildingId, setSelectedBuildingId] = useState(mockCampusLocations[0].id);
  const [selectedCenter, setSelectedCenter] = useState<UdgCenterLocation>(
    mockUdgCenters[0]
  );

  const activeBuilding =
    mockCampusLocations.find((loc) => loc.id === selectedBuildingId) ??
    mockCampusLocations[0];

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-[#F59E0B]" />
          <h1 className="text-xl sm:text-2xl font-black text-gray-950">
            Módulo de orientación
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-gray-600 mt-1">
          Directorio de edificios y oficinas clave dentro de CUCEI junto con un mapa interactivo
          de la Red Universitaria UdeG.
        </p>
      </div>

      {/* Section 1: CUCEI Directory + Interactive Campus Pin Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Directory Cards */}
        <section className="lg:col-span-7 space-y-3">
          <h2 className="text-base sm:text-lg font-extrabold text-gray-950">
            Directorio de ubicaciones en CUCEI
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {mockCampusLocations.map((location) => {
              const isSelected = location.id === selectedBuildingId;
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
                      <span className="text-[11px] font-bold text-amber-900">
                        {LOCATION_CATEGORY_LABELS[location.category]}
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

        {/* Interactive CUCEI Quick Blueprint + Active Location Card */}
        <aside className="lg:col-span-5 bg-white rounded-2xl border border-amber-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-black text-gray-950">Croquis rápido — CUCEI</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-900">
              {activeBuilding.buildingCode}
            </span>
          </div>

          <div className="relative w-full aspect-[4/3] rounded-2xl bg-gradient-to-br from-amber-50 to-[#FEF3C7] border border-amber-300 overflow-hidden">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {/* Campus Avenue & Paths */}
              <path d="M5 12 L95 12" stroke="#D97706" strokeWidth="2.5" strokeDasharray="3 2" />
              <text x="50" y="9" textAnchor="middle" fontSize="3.4" fontWeight="700" fill="#92400E">
                Blvd. Marcelino García Barragán
              </text>
              <path d="M22 25 L76 25 L76 68 L22 68 Z" fill="none" stroke="#FCD34D" strokeWidth="1.5" />
              <path d="M50 15 L50 85" stroke="#FDE68A" strokeWidth="2" />
              <path d="M15 45 L88 45" stroke="#FDE68A" strokeWidth="2" />

              {mockCampusLocations.map((loc) => {
                if (!loc.coordinates) return null;
                const isSelected = loc.id === activeBuilding.id;
                return (
                  <g
                    key={loc.id}
                    onClick={() => setSelectedBuildingId(loc.id)}
                    className="cursor-pointer"
                  >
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
                      y={loc.coordinates.y - 6}
                      textAnchor="middle"
                      fontSize="3.3"
                      fontWeight="800"
                      fill="#1F2937"
                    >
                      {loc.buildingCode.split(' ')[0]} {loc.buildingCode.split(' ')[1] ?? ''}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="bg-amber-50 rounded-xl p-3.5 border border-amber-200 space-y-1">
            <p className="text-xs font-extrabold text-amber-900">
              {activeBuilding.buildingCode} · {activeBuilding.floor}
            </p>
            <p className="text-sm font-black text-gray-950">{activeBuilding.name}</p>
            <p className="text-xs text-gray-700 leading-relaxed">
              {activeBuilding.description}
            </p>
          </div>
        </aside>
      </div>

      {/* Section 2: Interactive Sample Map of UdeG University Centers */}
      <section className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-black text-gray-950 flex items-center gap-2">
              <Navigation className="w-5 h-5 text-[#F59E0B]" />
              <span>Mapa interactivo de Centros Universitarios UdeG (ZMG)</span>
            </h2>
            <p className="text-xs text-gray-600 mt-0.5">
              Haz clic sobre cualquier centro universitario para consultar su ubicación y áreas
              principales.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Interactive Map Canvas */}
          <div className="lg:col-span-7 relative rounded-2xl border border-amber-300 bg-gradient-to-br from-[#FFFBEB] via-amber-50 to-amber-100/70 p-3 overflow-hidden">
            <svg
              viewBox="0 0 100 100"
              className="w-full h-64 sm:h-80 select-none"
              role="img"
              aria-label="Mapa interactivo de muestra de los Centros Universitarios de la UdeG"
            >
              {/* Stylized Guadalajara Metropolitan Grid */}
              <circle cx="50" cy="50" r="34" fill="none" stroke="#FCD34D" strokeWidth="1" strokeDasharray="2 2" />
              <path d="M8 50 L92 50" stroke="#FDE68A" strokeWidth="1.5" />
              <path d="M50 8 L50 92" stroke="#FDE68A" strokeWidth="1.5" />
              <text x="50" y="96" textAnchor="middle" fontSize="3.2" fontWeight="700" fill="#92400E">
                Zona Metropolitana de Guadalajara — Red Universitaria UdeG
              </text>

              {mockUdgCenters.map((center) => {
                const isSelected = center.id === selectedCenter.id;
                return (
                  <g
                    key={center.id}
                    onClick={() => setSelectedCenter(center)}
                    className="cursor-pointer"
                  >
                    {center.isCurrentCampus && (
                      <circle
                        cx={center.x}
                        cy={center.y}
                        r="8"
                        fill="#F59E0B"
                        opacity="0.25"
                      />
                    )}
                    <circle
                      cx={center.x}
                      cy={center.y}
                      r={isSelected ? 4.8 : 3.6}
                      fill={
                        isSelected
                          ? '#92400E'
                          : center.isCurrentCampus
                            ? '#D97706'
                            : '#F59E0B'
                      }
                      stroke="#FFFFFF"
                      strokeWidth="1.4"
                    />
                    <text
                      x={center.x}
                      y={center.y - 5.5}
                      textAnchor="middle"
                      fontSize="3.6"
                      fontWeight="900"
                      fill={isSelected ? '#78350F' : '#1F2937'}
                    >
                      {center.acronym}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Selected Center Info + Quick Pills */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-amber-50 rounded-2xl border border-amber-300 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-[#F59E0B] text-gray-950 text-xs font-black">
                  {selectedCenter.acronym}
                </span>
                {selectedCenter.isCurrentCampus && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold">
                    Tu campus actual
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
                  onClick={() => setSelectedCenter(center)}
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
    </div>
  );
}
