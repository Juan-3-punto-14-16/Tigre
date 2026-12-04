import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Dumbbell,
  Loader2,
  MapPin,
  RefreshCw,
  User,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/useAuth';
import {
  dropWorkshopEnrollment,
  enrollInWorkshop,
  getWorkshopsOverview,
  type EnrolledWorkshopItem,
} from '../services/workshopsService';
import type { Workshop } from '../types';

const CATEGORY_LABELS: Record<Workshop['category'], string> = {
  technology: 'Tecnología',
  academic: 'Académico',
  sports: 'Deportes',
  culture: 'Cultura',
};

interface FeedbackBanner {
  type: 'success' | 'error';
  message: string;
}

interface WorkshopCardProps {
  workshop: Workshop;
  isEnrolled: boolean;
  isProcessing: boolean;
  onAction: (workshop: Workshop) => void;
}

function WorkshopCard({ workshop, isEnrolled, isProcessing, onAction }: WorkshopCardProps) {
  const isFull = !isEnrolled && workshop.availableSeats <= 0;

  return (
    <article
      className={`bg-white rounded-2xl border p-5 shadow-sm flex flex-col justify-between gap-4 ${
        isEnrolled ? 'border-emerald-300 ring-1 ring-emerald-100' : 'border-amber-200'
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900">
              {CATEGORY_LABELS[workshop.category]}
            </span>
            {isEnrolled && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Inscrito
              </span>
            )}
          </div>

          {workshop.creditsValue !== undefined && workshop.creditsValue > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              <Award className="w-3.5 h-3.5" />
              +{workshop.creditsValue} créd.
            </span>
          )}
        </div>

        <div>
          <h3 className="text-base font-black text-gray-950 leading-snug">{workshop.title}</h3>
          <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">{workshop.description}</p>
        </div>

        <div className="space-y-1.5 text-xs text-gray-700 pt-1">
          <p className="flex items-center gap-2 font-semibold">
            <User className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{workshop.instructor}</span>
          </p>
          <p className="flex items-center gap-2 font-semibold">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{workshop.schedule}</span>
          </p>
          <p className="flex items-center gap-2 font-semibold">
            <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{workshop.location}</span>
          </p>
        </div>
      </div>

      <div
        className={`pt-3 border-t flex items-center justify-between gap-2 ${
          isEnrolled ? 'border-emerald-100' : 'border-amber-100'
        }`}
      >
        <span className="inline-flex items-center gap-1 text-xs font-bold text-gray-600">
          <Users className="w-4 h-4 text-amber-600" />
          {workshop.availableSeats}/{workshop.totalSeats} cupos
        </span>

        <button
          type="button"
          disabled={isProcessing || isFull}
          onClick={() => onAction(workshop)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition ${
            isFull
              ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
              : isEnrolled
                ? 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 cursor-pointer disabled:opacity-60'
                : 'bg-[#F59E0B] hover:bg-amber-600 text-gray-950 shadow-xs cursor-pointer disabled:opacity-60'
          }`}
        >
          {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>
            {isProcessing
              ? isEnrolled
                ? 'Procesando...'
                : 'Inscribiendo...'
              : isEnrolled
                ? 'Darse de baja'
                : isFull
                  ? 'Sin cupos'
                  : 'Inscribirse'}
          </span>
        </button>
      </div>
    </article>
  );
}

export function WorkshopsPage() {
  const { student } = useAuth();
  const studentId = student?.id;
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | Workshop['category']>('ALL');
  const [enrolledWorkshops, setEnrolledWorkshops] = useState<EnrolledWorkshopItem[]>([]);
  const [availableWorkshops, setAvailableWorkshops] = useState<Workshop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [processingWorkshopId, setProcessingWorkshopId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getWorkshopsOverview(studentId)
      .then((overview) => {
        if (cancelled) return;
        setEnrolledWorkshops(overview.enrolled);
        setAvailableWorkshops(overview.available);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error('[WorkshopsPage] Failed to load workshops:', error);
        const message =
          error instanceof Error && error.message
            ? error.message
            : 'No se pudieron cargar los talleres desde Supabase.';
        setLoadError(message);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [studentId, reloadToken]);

  const handleRetryLoad = () => {
    setIsLoading(true);
    setLoadError(null);
    setReloadToken((prev) => prev + 1);
  };

  const filteredAvailableWorkshops = useMemo(
    () =>
      availableWorkshops.filter(
        (workshop) => selectedCategory === 'ALL' || workshop.category === selectedCategory,
      ),
    [availableWorkshops, selectedCategory],
  );

  const totalEnrolledCredits = useMemo(
    () => enrolledWorkshops.reduce((sum, item) => sum + (item.workshop.creditsValue ?? 0), 0),
    [enrolledWorkshops],
  );

  const handleEnroll = async (workshop: Workshop) => {
    if (!student?.id) {
      setFeedback({
        type: 'error',
        message: 'Debes iniciar sesión como estudiante para inscribirte a un taller.',
      });
      return;
    }

    setProcessingWorkshopId(workshop.id);
    setFeedback(null);
    try {
      const result = await enrollInWorkshop(student.id, workshop.id);
      const updatedWorkshop: Workshop = {
        ...workshop,
        availableSeats: result.availableSeats,
      };

      setAvailableWorkshops((prev) => prev.filter((item) => item.id !== workshop.id));
      setEnrolledWorkshops((prev) => [
        { workshop: updatedWorkshop, enrollment: result.enrollment },
        ...prev,
      ]);
      setFeedback({
        type: 'success',
        message: `Te inscribiste correctamente en "${workshop.title}".`,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo completar la inscripción al taller.';
      setFeedback({ type: 'error', message });
    } finally {
      setProcessingWorkshopId(null);
    }
  };

  const handleDrop = async (workshop: Workshop) => {
    if (!student?.id) {
      return;
    }

    setProcessingWorkshopId(workshop.id);
    setFeedback(null);
    try {
      const result = await dropWorkshopEnrollment(student.id, workshop.id);
      const updatedWorkshop: Workshop = {
        ...workshop,
        availableSeats: result.availableSeats,
      };

      setEnrolledWorkshops((prev) => prev.filter((item) => item.workshop.id !== workshop.id));
      setAvailableWorkshops((prev) =>
        [...prev, updatedWorkshop].sort((a, b) => a.title.localeCompare(b.title, 'es')),
      );
      setFeedback({
        type: 'success',
        message: `Te diste de baja de "${workshop.title}" y se liberó tu cupo.`,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo dar de baja el taller.';
      setFeedback({ type: 'error', message });
    } finally {
      setProcessingWorkshopId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-[#F59E0B]" />
            <h1 className="text-xl sm:text-2xl font-black text-gray-950">
              Actividades — Talleres CUCEI
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Explora talleres extracurriculares, clubes tecnológicos y actividades deportivas con
            créditos complementarios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
            {enrolledWorkshops.length}{' '}
            {enrolledWorkshops.length === 1 ? 'taller inscrito' : 'talleres inscritos'}
          </span>
          {totalEnrolledCredits > 0 && (
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold bg-amber-50 text-amber-900 border border-amber-200">
              <Award className="w-3.5 h-3.5 text-amber-600" />+{totalEnrolledCredits} créd.
            </span>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-amber-200 p-10 shadow-sm flex flex-col items-center justify-center gap-3 text-gray-600">
          <Loader2 className="w-6 h-6 animate-spin text-[#F59E0B]" />
          <p className="text-sm font-semibold">Cargando talleres desde Supabase...</p>
        </div>
      ) : loadError ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-bold text-red-800">{loadError}</p>
          <button
            type="button"
            onClick={handleRetryLoad}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold bg-red-600 hover:bg-red-700 text-white transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reintentar</span>
          </button>
        </div>
      ) : (
        <>
          {/* Section 1: Enrolled Workshops (shown first only when student has at least one) */}
          {enrolledWorkshops.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-black text-gray-950 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Talleres inscritos ({enrolledWorkshops.length})</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {enrolledWorkshops.map(({ workshop }) => (
                  <WorkshopCard
                    key={workshop.id}
                    workshop={workshop}
                    isEnrolled
                    isProcessing={processingWorkshopId === workshop.id}
                    onAction={handleDrop}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Section 2: Available Workshops Catalog */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h2 className="text-base sm:text-lg font-black text-gray-950">
                Talleres disponibles ({filteredAvailableWorkshops.length})
              </h2>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    selectedCategory === 'ALL'
                      ? 'bg-[#F59E0B] text-gray-950 shadow-xs'
                      : 'bg-amber-100/70 hover:bg-amber-200 text-amber-950'
                  }`}
                >
                  Todos
                </button>
                {(Object.keys(CATEGORY_LABELS) as Workshop['category'][]).map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      selectedCategory === category
                        ? 'bg-[#F59E0B] text-gray-950 shadow-xs'
                        : 'bg-amber-100/70 hover:bg-amber-200 text-amber-950'
                    }`}
                  >
                    {CATEGORY_LABELS[category]}
                  </button>
                ))}
              </div>
            </div>

            {filteredAvailableWorkshops.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredAvailableWorkshops.map((workshop) => (
                  <WorkshopCard
                    key={workshop.id}
                    workshop={workshop}
                    isEnrolled={false}
                    isProcessing={processingWorkshopId === workshop.id}
                    onAction={handleEnroll}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white/90 rounded-2xl border border-amber-200 p-8 text-center text-sm font-semibold text-gray-600">
                {availableWorkshops.length === 0
                  ? 'Ya estás inscrito en todos los talleres disponibles.'
                  : 'No hay talleres disponibles en esta categoría.'}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
