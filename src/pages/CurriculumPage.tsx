import { ExternalLink, ImageOff, Map, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/useAuth';
import { resolveCurriculumForCareer } from '../data/curriculumCatalog';

const MIN_ZOOM = 60;
const MAX_ZOOM = 240;
const ZOOM_STEP = 20;

interface CurriculumImageCanvasProps {
  imageSrc: string;
  careerName: string;
  zoom: number;
  hasError: boolean;
  onImageError: () => void;
}

function CurriculumImageCanvas({
  imageSrc,
  careerName,
  zoom,
  hasError,
  onImageError,
}: CurriculumImageCanvasProps) {
  if (hasError) {
    return (
      <div className="min-h-[360px] rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/70 p-8 flex flex-col items-center justify-center text-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
          <ImageOff className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-md">
          <h2 className="text-base font-black text-gray-950">
            Malla curricular pendiente para {careerName}
          </h2>
          <p className="text-xs sm:text-sm text-gray-600">
            Aún no se ha agregado la imagen correspondiente a esta carrera.
          </p>
        </div>
        <div className="bg-white border border-amber-200 rounded-xl px-4 py-2.5 text-xs text-gray-700 space-y-1">
          <p className="font-bold text-gray-900">Para mostrarla aquí:</p>
          <p>
            Coloca el archivo en <code className="font-mono text-amber-800">public{imageSrc}</code>{' '}
            o ajusta su ruta en{' '}
            <code className="font-mono text-amber-800">src/data/curriculumCatalog.ts</code>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="mx-auto transition-all duration-200"
      style={{ width: `${zoom}%`, minWidth: '100%' }}
    >
      <img
        src={imageSrc}
        alt={`Malla Curricular ${careerName}`}
        onError={onImageError}
        className="w-full h-auto rounded-lg border border-gray-200 select-none"
      />
    </div>
  );
}

export function CurriculumPage() {
  const { student } = useAuth();
  const [zoom, setZoom] = useState(100);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const curriculum = resolveCurriculumForCareer(student?.career);
  const imageLoadFailed = failedSrc === curriculum.imageSrc;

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
              Malla curricular — {curriculum.displayName}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Plan de estudios {student?.campus ?? 'CUCEI'} · Créditos acumulados:{' '}
            <span className="font-extrabold text-amber-800">
              {student?.creditsEarned ?? 0} / {student?.totalCredits ?? 0}
            </span>
          </p>
        </div>

        {/* Zoom Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM || imageLoadFailed}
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
            disabled={zoom >= MAX_ZOOM || imageLoadFailed}
            aria-label="Acercar malla curricular"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-[#F59E0B] hover:bg-amber-600 disabled:opacity-40 text-gray-950 transition cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
            <span className="hidden sm:inline">Acercar</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={imageLoadFailed}
            aria-label="Restablecer zoom"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white hover:bg-amber-50 disabled:opacity-40 border border-amber-200 text-gray-800 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>100%</span>
          </button>

          {!imageLoadFailed && (
            <a
              href={curriculum.imageSrc}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-gray-900 hover:bg-gray-800 text-white transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Abrir imagen</span>
            </a>
          )}
        </div>
      </div>

      {/* Scrollable Zoom Viewer */}
      <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-3 sm:p-4 overflow-auto max-h-[72vh]">
        <CurriculumImageCanvas
          key={curriculum.imageSrc}
          imageSrc={curriculum.imageSrc}
          careerName={curriculum.displayName}
          zoom={zoom}
          hasError={imageLoadFailed}
          onImageError={() => setFailedSrc(curriculum.imageSrc)}
        />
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
