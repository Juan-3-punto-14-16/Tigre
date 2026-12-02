import { ExternalLink, Map, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/useAuth';

const MIN_ZOOM = 60;
const MAX_ZOOM = 240;
const ZOOM_STEP = 20;

export function CurriculumPage() {
  const { student } = useAuth();
  const [zoom, setZoom] = useState(100);

  const handleZoomIn = () => setZoom((prev) => Math.min(MAX_ZOOM, prev + ZOOM_STEP));
  const handleZoomOut = () => setZoom((prev) => Math.max(MIN_ZOOM, prev - ZOOM_STEP));
  const handleReset = () => setZoom(100);

  return (
    <div className="space-y-5">
      {/* Header & Progress */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Map className="w-5 h-5 text-[#F59E0B]" />
            <h1 className="text-xl sm:text-2xl font-black text-gray-950">
              Malla curricular — Ingeniería Informática
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Plan de estudios CUCEI · Créditos acumulados:{' '}
            <span className="font-extrabold text-amber-800">
              {student?.creditsEarned ?? 256} / {student?.totalCredits ?? 344}
            </span>
          </p>
        </div>

        {/* Zoom Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Alejar malla curricular"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-amber-100 hover:bg-amber-200 disabled:opacity-40 text-amber-950 transition cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
            <span className="hidden sm:inline">Alejar</span>
          </button>

          <span className="px-3 py-2 rounded-xl bg-gray-100 text-xs font-extrabold text-gray-900 min-w-[64px] text-center">
            {zoom}%
          </span>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Acercar malla curricular"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-[#F59E0B] hover:bg-amber-600 disabled:opacity-40 text-gray-950 transition cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
            <span className="hidden sm:inline">Acercar</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Restablecer zoom"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white hover:bg-amber-50 border border-amber-200 text-gray-800 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>100%</span>
          </button>

          <a
            href="/images/curriculum-info.jpg"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-gray-900 hover:bg-gray-800 text-white transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Abrir imagen</span>
          </a>
        </div>
      </div>

      {/* Scrollable Zoom Viewer */}
      <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-3 sm:p-4 overflow-auto max-h-[72vh]">
        <div
          className="mx-auto transition-all duration-200"
          style={{ width: `${zoom}%`, minWidth: '100%' }}
        >
          <img
            src="/images/curriculum-info.jpg"
            alt="Malla Curricular Ingeniería Informática CUCEI"
            className="w-full h-auto rounded-lg border border-gray-200 select-none"
          />
        </div>
      </div>

      {/* Color Legend */}
      <div className="bg-white/90 rounded-2xl border border-amber-200 p-4 flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-gray-700">
        <span className="inline-flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-blue-800" />
          Básica Común
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-amber-500" />
          Básica Particular Obligatoria
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-purple-700" />
          Especializante Obligatoria
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-pink-600" />
          Proyectos Modulares / Talleres
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-emerald-600" />
          Optativas / Seminarios
        </span>
      </div>
    </div>
  );
}
