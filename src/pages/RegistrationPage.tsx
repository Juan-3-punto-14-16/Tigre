import {
  AlertTriangle,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Filter,
  GraduationCap,
  Layers,
  Loader2,
  MapPin,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/useAuth';
import {
  CURRENT_CYCLE,
  DAY_LABELS_ES,
  formatScheduleLabel,
  type EnrichedSection,
} from '../data/mockData';
import {
  confirmStudentRegistration,
  dropStudentEnrollment,
  getAcademicOffer,
  getStudentRegistrationContext,
  type ActiveEnrollmentSummary,
} from '../services/registrationService';
import type { ScheduleSlot } from '../types';

type RegistrationTab = 'offer' | 'registered';

interface BannerFeedback {
  type: 'success' | 'error' | 'warning';
  message: string;
}

interface ConflictDetail {
  subjectName: string;
  sectionCode: string;
  day: ScheduleSlot['day'];
  startTime: string;
  endTime: string;
}

interface DropConfirmationTarget {
  source: 'catalog' | 'summary';
  enrollmentId: string;
}

interface EnrolledCatalogItem {
  enrollment: ActiveEnrollmentSummary;
  item: EnrichedSection;
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

function slotsOverlap(a: ScheduleSlot, b: ScheduleSlot): boolean {
  if (a.day !== b.day) {
    return false;
  }
  return toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime);
}

function findScheduleConflict(
  candidateSchedule: ScheduleSlot[],
  existingItems: { subjectName: string; sectionCode: string; schedule: ScheduleSlot[] }[],
): ConflictDetail | null {
  for (const existing of existingItems) {
    for (const candidateSlot of candidateSchedule) {
      for (const existingSlot of existing.schedule) {
        if (slotsOverlap(candidateSlot, existingSlot)) {
          return {
            subjectName: existing.subjectName,
            sectionCode: existing.sectionCode,
            day: existingSlot.day,
            startTime: existingSlot.startTime,
            endTime: existingSlot.endTime,
          };
        }
      }
    }
  }
  return null;
}

interface DropActionControlProps {
  source: 'catalog' | 'summary';
  enrollmentId: string;
  sectionId: string;
  subjectName: string;
  confirmTarget: DropConfirmationTarget | null;
  droppingEnrollmentId: string | null;
  onRequestDrop: (target: DropConfirmationTarget) => void;
  onCancelDrop: () => void;
  onConfirmDrop: (enrollmentId: string, sectionId: string, subjectName: string) => void;
}

function DropActionControl({
  source,
  enrollmentId,
  sectionId,
  subjectName,
  confirmTarget,
  droppingEnrollmentId,
  onRequestDrop,
  onCancelDrop,
  onConfirmDrop,
}: DropActionControlProps) {
  const isConfirming =
    confirmTarget?.source === source && confirmTarget.enrollmentId === enrollmentId;
  const isDropping = droppingEnrollmentId === enrollmentId;

  if (isConfirming) {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={isDropping}
          onClick={() => onConfirmDrop(enrollmentId, sectionId, subjectName)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold bg-red-600 hover:bg-red-700 text-white transition cursor-pointer disabled:opacity-60"
        >
          {isDropping && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>{isDropping ? 'Bajando...' : 'Sí, dar de baja'}</span>
        </button>
        <button
          type="button"
          disabled={isDropping}
          onClick={onCancelDrop}
          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 transition cursor-pointer"
        >
          Cancelar
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={droppingEnrollmentId !== null}
      onClick={() => onRequestDrop({ source, enrollmentId })}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition cursor-pointer disabled:opacity-50"
    >
      <Trash2 className="w-3.5 h-3.5" />
      <span>Dar de baja</span>
    </button>
  );
}

interface RegistrationSectionCardProps {
  item: EnrichedSection;
  isCompleted: boolean;
  activeEnrollment?: ActiveEnrollmentSummary;
  isPreselected: boolean;
  confirmTarget: DropConfirmationTarget | null;
  droppingEnrollmentId: string | null;
  onSelect: () => void;
  onRemovePreselected: () => void;
  onRequestDrop: (target: DropConfirmationTarget) => void;
  onCancelDrop: () => void;
  onConfirmDrop: (enrollmentId: string, sectionId: string, subjectName: string) => void;
}

function RegistrationSectionCard({
  item,
  isCompleted,
  activeEnrollment,
  isPreselected,
  confirmTarget,
  droppingEnrollmentId,
  onSelect,
  onRemovePreselected,
  onRequestDrop,
  onCancelDrop,
  onConfirmDrop,
}: RegistrationSectionCardProps) {
  const { section, subject, professor } = item;
  const isEnrolled = Boolean(activeEnrollment);
  const isFull = section.availableSeats <= 0;

  return (
    <article
      className={`rounded-2xl border shadow-sm transition p-4 sm:p-5 flex flex-col justify-between gap-4 ${
        isCompleted
          ? 'bg-gray-50/90 border-gray-200'
          : isEnrolled
            ? 'bg-emerald-50/40 border-emerald-300'
            : isPreselected
              ? 'bg-amber-50/70 border-[#F59E0B] ring-2 ring-[#F59E0B]/30'
              : 'bg-white border-amber-200 hover:shadow-md'
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
              {subject.code}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-100 text-gray-800">
              Sección {section.sectionCode}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800">
              NRC {section.nrc}
            </span>
          </div>

          {isCompleted ? (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-slate-200 text-slate-700">
              Ya cursada
            </span>
          ) : isEnrolled ? (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
              Inscrita
            </span>
          ) : isPreselected ? (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#F59E0B] text-gray-950">
              Preseleccionada
            </span>
          ) : (
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                isFull
                  ? 'bg-red-100 text-red-700'
                  : section.availableSeats <= 5
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {isFull ? 'Sin cupos' : `${section.availableSeats} cupos libres`}
            </span>
          )}
        </div>

        <h3 className="text-base font-extrabold text-gray-950 leading-snug">
          {subject.name}
        </h3>
        <p className="text-xs font-medium text-gray-500 mt-0.5">
          {subject.department} · {subject.credits} créditos
        </p>

        {isCompleted && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
            <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Ya cursaste esta materia</span>
          </p>
        )}

        <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-700">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="font-semibold truncate">{professor.fullName}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="font-semibold">{section.classroom}</span>
          </div>
          <div className="flex items-center gap-2 sm:col-span-2">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="font-semibold">{formatScheduleLabel(section.schedule)}</span>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-amber-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs text-gray-600">
          <span className="inline-flex items-center gap-1 font-semibold">
            <Users className="w-3.5 h-3.5 text-amber-600" />
            Cupos: {section.availableSeats}/{section.totalSeats}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold">
            <BookOpen className="w-3.5 h-3.5 text-amber-600" />
            Ciclo {section.cycle}
          </span>
        </div>

        {isCompleted ? (
          <button
            type="button"
            disabled
            className="px-4 py-2 rounded-xl text-xs font-extrabold bg-gray-200 text-gray-500 cursor-not-allowed"
          >
            Ya cursada
          </button>
        ) : isEnrolled && activeEnrollment ? (
          <DropActionControl
            source="catalog"
            enrollmentId={activeEnrollment.enrollmentId}
            sectionId={section.id}
            subjectName={subject.name}
            confirmTarget={confirmTarget}
            droppingEnrollmentId={droppingEnrollmentId}
            onRequestDrop={onRequestDrop}
            onCancelDrop={onCancelDrop}
            onConfirmDrop={onConfirmDrop}
          />
        ) : isPreselected ? (
          <button
            type="button"
            onClick={onRemovePreselected}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-200 hover:bg-amber-300 text-amber-950 transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Quitar</span>
          </button>
        ) : isFull ? (
          <button
            type="button"
            disabled
            className="px-4 py-2 rounded-xl text-xs font-extrabold bg-gray-200 text-gray-500 cursor-not-allowed"
          >
            Sin cupo
          </button>
        ) : (
          <button
            type="button"
            onClick={onSelect}
            className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#F59E0B] hover:bg-amber-600 text-gray-950 shadow-sm active:scale-95 transition cursor-pointer"
          >
            Seleccionar
          </button>
        )}
      </div>
    </article>
  );
}

export function RegistrationPage() {
  const { student } = useAuth();
  const studentId = student?.id ?? null;

  const [offeredSections, setOfferedSections] = useState<EnrichedSection[]>([]);
  const [activeEnrollments, setActiveEnrollments] = useState<ActiveEnrollmentSummary[]>([]);
  const [completedSubjectIds, setCompletedSubjectIds] = useState<string[]>([]);
  const [preselectedIds, setPreselectedIds] = useState<string[]>([]);

  const [activeTab, setActiveTab] = useState<RegistrationTab>('offer');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const [isLoading, setIsLoading] = useState(() => Boolean(studentId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<BannerFeedback | null>(null);
  const [confirmDropTarget, setConfirmDropTarget] = useState<DropConfirmationTarget | null>(
    null,
  );
  const [droppingEnrollmentId, setDroppingEnrollmentId] = useState<string | null>(null);
  const [isConfirmingRegistration, setIsConfirmingRegistration] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const refreshData = useCallback(() => {
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    if (!studentId) {
      return;
    }

    let cancelled = false;

    Promise.all([
      getAcademicOffer(CURRENT_CYCLE),
      getStudentRegistrationContext(studentId, CURRENT_CYCLE),
    ])
      .then(([offer, context]) => {
        if (!cancelled) {
          setOfferedSections(offer);
          setActiveEnrollments(context.activeEnrollments);
          setCompletedSubjectIds(context.completedSubjectIds);
          setLoadError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(
            'No se pudo cargar la oferta académica y tu situación escolar desde Supabase.',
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
  }, [studentId, reloadToken]);

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError(null);
    refreshData();
  };

  const completedSubjectSet = useMemo(
    () => new Set(completedSubjectIds),
    [completedSubjectIds],
  );

  const activeEnrollmentBySectionId = useMemo(
    () => new Map(activeEnrollments.map((item) => [item.sectionId, item])),
    [activeEnrollments],
  );

  const enrolledCatalogItems = useMemo<EnrichedSection[]>(() => {
    const enrolledSectionIds = new Set(activeEnrollments.map((item) => item.sectionId));
    return offeredSections.filter((item) => enrolledSectionIds.has(item.section.id));
  }, [activeEnrollments, offeredSections]);

  const enrolledWithEnrollment = useMemo<EnrolledCatalogItem[]>(
    () =>
      enrolledCatalogItems
        .map((item) => {
          const enrollment = activeEnrollmentBySectionId.get(item.section.id);
          return enrollment ? { enrollment, item } : null;
        })
        .filter((entry): entry is EnrolledCatalogItem => Boolean(entry)),
    [enrolledCatalogItems, activeEnrollmentBySectionId],
  );

  const preselectedSections = useMemo(
    () =>
      preselectedIds
        .map((id) => offeredSections.find((item) => item.section.id === id))
        .filter((item): item is EnrichedSection => Boolean(item)),
    [preselectedIds, offeredSections],
  );

  const departments = useMemo(
    () => Array.from(new Set(offeredSections.map((item) => item.subject.department))).sort(),
    [offeredSections],
  );

  const filteredSections = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return offeredSections.filter(({ section, subject, professor }) => {
      const matchesSearch =
        !query ||
        subject.code.toLowerCase().includes(query) ||
        subject.name.toLowerCase().includes(query) ||
        section.nrc.toLowerCase().includes(query) ||
        professor.fullName.toLowerCase().includes(query);

      const matchesDepartment =
        selectedDepartment === 'ALL' || subject.department === selectedDepartment;

      const matchesSeats = !onlyAvailable || section.availableSeats > 0;

      return matchesSearch && matchesDepartment && matchesSeats;
    });
  }, [offeredSections, searchQuery, selectedDepartment, onlyAvailable]);

  const handleSelectSection = (candidate: EnrichedSection) => {
    const { section, subject } = candidate;

    if (completedSubjectSet.has(subject.id)) {
      setFeedback({
        type: 'warning',
        message: `Ya cursaste y aprobaste "${subject.name}". No puedes seleccionarla nuevamente.`,
      });
      return;
    }

    if (section.availableSeats <= 0) {
      setFeedback({
        type: 'warning',
        message: `La sección ${section.sectionCode} de "${subject.name}" no cuenta con cupos disponibles.`,
      });
      return;
    }

    const enrolledSameSubject = activeEnrollments.find(
      (item) => item.subjectId === subject.id,
    );
    if (enrolledSameSubject) {
      setFeedback({
        type: 'error',
        message: `Ya estás inscrito en "${subject.name}" (Sección ${enrolledSameSubject.sectionCode}).`,
      });
      return;
    }

    const preselectedSameSubject = preselectedSections.find(
      (item) => item.subject.id === subject.id,
    );
    if (preselectedSameSubject) {
      setFeedback({
        type: 'error',
        message: `Ya preseleccionaste otra sección de "${subject.name}" (Sección ${preselectedSameSubject.section.sectionCode}).`,
      });
      return;
    }

    const occupiedSchedules = [
      ...activeEnrollments.map((item) => ({
        subjectName: item.subjectName,
        sectionCode: item.sectionCode,
        schedule: item.schedule,
      })),
      ...preselectedSections.map((item) => ({
        subjectName: item.subject.name,
        sectionCode: item.section.sectionCode,
        schedule: item.section.schedule,
      })),
    ];

    const conflict = findScheduleConflict(section.schedule, occupiedSchedules);
    if (conflict) {
      setFeedback({
        type: 'error',
        message: `Choque de horario: "${subject.name}" (${section.sectionCode}) se traslapa el ${DAY_LABELS_ES[conflict.day]} (${conflict.startTime}-${conflict.endTime}) con "${conflict.subjectName}" (Sección ${conflict.sectionCode}).`,
      });
      return;
    }

    setPreselectedIds((prev) => [...prev, section.id]);
    setFeedback({
      type: 'success',
      message: `"${subject.name}" (Sección ${section.sectionCode}) agregada a tu preselección. Confirma al final de la pantalla para inscribirte.`,
    });
  };

  const handleRemovePreselected = (sectionId: string) => {
    setPreselectedIds((prev) => prev.filter((id) => id !== sectionId));
    setFeedback(null);
  };

  const handleConfirmDrop = async (
    enrollmentId: string,
    sectionId: string,
    subjectName: string,
  ) => {
    setDroppingEnrollmentId(enrollmentId);
    setFeedback(null);

    try {
      await dropStudentEnrollment(enrollmentId, sectionId);
      setConfirmDropTarget(null);
      setActiveEnrollments((prev) =>
        prev.filter((item) => item.enrollmentId !== enrollmentId),
      );
      setOfferedSections((prev) =>
        prev.map((item) =>
          item.section.id === sectionId
            ? {
                ...item,
                section: {
                  ...item.section,
                  availableSeats: Math.min(
                    item.section.totalSeats,
                    item.section.availableSeats + 1,
                  ),
                },
              }
            : item,
        ),
      );
      setFeedback({
        type: 'success',
        message: `Se dio de baja "${subjectName}" correctamente y se liberó 1 cupo en la sección.`,
      });
      refreshData();
    } catch {
      setFeedback({
        type: 'error',
        message: `No se pudo dar de baja "${subjectName}". Intenta nuevamente.`,
      });
    } finally {
      setDroppingEnrollmentId(null);
    }
  };

  const handleConfirmRegistration = async () => {
    if (!studentId || preselectedIds.length === 0) {
      return;
    }

    setIsConfirmingRegistration(true);
    setFeedback(null);

    try {
      const result = await confirmStudentRegistration(studentId, preselectedIds);
      const succeededSet = new Set(result.succeededSectionIds);

      if (result.succeededSectionIds.length > 0 && result.failedResults.length === 0) {
        const names = preselectedSections
          .filter((item) => succeededSet.has(item.section.id))
          .map((item) => item.subject.name)
          .join(', ');
        setPreselectedIds([]);
        setFeedback({
          type: 'success',
          message: `¡Registro confirmado! Se inscribieron ${result.succeededSectionIds.length} materia(s): ${names}.`,
        });
      } else if (result.succeededSectionIds.length > 0) {
        const firstError = result.failedResults[0]?.message ?? 'Error desconocido';
        setPreselectedIds((prev) => prev.filter((id) => !succeededSet.has(id)));
        setFeedback({
          type: 'warning',
          message: `Se registraron ${result.succeededSectionIds.length} materia(s), pero ${result.failedResults.length} no se pudieron inscribir: ${firstError}`,
        });
      } else {
        setFeedback({
          type: 'error',
          message:
            result.failedResults[0]?.message ??
            'No se pudo registrar ninguna de las materias seleccionadas.',
        });
      }

      refreshData();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Ocurrió un error al confirmar tu registro en Supabase. Intenta nuevamente.',
      });
    } finally {
      setIsConfirmingRegistration(false);
    }
  };

  const totalPreselectedCredits = preselectedSections.reduce(
    (sum, item) => sum + item.subject.credits,
    0,
  );

  const totalEnrolledCredits = enrolledCatalogItems.reduce(
    (sum, item) => sum + item.subject.credits,
    0,
  );

  const displayedCatalogSections =
    activeTab === 'offer' ? filteredSections : enrolledCatalogItems;

  return (
    <div className="space-y-6">
      {/* Header, Tabs & Filters */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-gray-950">
              Registro de materias — Oferta {CURRENT_CYCLE}
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              Selecciona tus materias disponibles sin traslapes de horario y revisa tu carga
              confirmada para el siguiente semestre.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold border border-emerald-200">
              {enrolledCatalogItems.length} registradas
            </span>
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold border border-amber-300">
              {totalEnrolledCredits} créditos inscritos
            </span>
          </div>
        </div>

        {/* View Mode Tabs */}
        <div
          role="tablist"
          aria-label="Modo de visualización de registro"
          className="flex flex-wrap gap-2 pt-1 border-t border-amber-100"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'offer'}
            onClick={() => setActiveTab('offer')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              activeTab === 'offer'
                ? 'bg-[#F59E0B] text-gray-950 shadow-sm'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Oferta académica</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'registered'}
            onClick={() => setActiveTab('registered')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              activeTab === 'registered'
                ? 'bg-[#F59E0B] text-gray-950 shadow-sm'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200'
            }`}
          >
            <CalendarCheck2 className="w-4 h-4" />
            <span>
              Registradas para el siguiente semestre ({enrolledCatalogItems.length})
            </span>
          </button>
        </div>

        {/* Search & Filters (active in Oferta académica view) */}
        {activeTab === 'offer' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Buscar por clave (I7042), materia, NRC o profesor..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] focus:bg-white"
              />
            </div>

            <div className="md:col-span-4 relative">
              <Filter className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <select
                value={selectedDepartment}
                onChange={(event) => setSelectedDepartment(event.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] focus:bg-white"
              >
                <option value="ALL">Todos los departamentos</option>
                {departments.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </div>

            <label className="md:col-span-2 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs font-bold text-gray-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(event) => setOnlyAvailable(event.target.checked)}
                className="accent-[#F59E0B] w-4 h-4"
              />
              <span>Con cupo</span>
            </label>
          </div>
        )}
      </div>

      {/* Load Error Alert */}
      {loadError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-xs sm:text-sm font-semibold text-red-800">{loadError}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold transition cursor-pointer self-start sm:self-center"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Action / Validation Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 shadow-xs border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : feedback.type === 'warning'
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle
                className={`w-4 h-4 shrink-0 ${
                  feedback.type === 'warning' ? 'text-amber-600' : 'text-red-600'
                }`}
              />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Cerrar aviso"
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sections Grid */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-amber-200 p-10 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-7 h-7 text-[#F59E0B] animate-spin" />
          <p className="text-sm font-bold text-gray-700">
            Cargando oferta académica {CURRENT_CYCLE}...
          </p>
        </div>
      ) : displayedCatalogSections.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedCatalogSections.map((item) => {
            const { section, subject } = item;
            const isCompleted = completedSubjectSet.has(subject.id);
            const activeEnrollment = activeEnrollmentBySectionId.get(section.id);
            const isPreselected = preselectedIds.includes(section.id);

            return (
              <RegistrationSectionCard
                key={section.id}
                item={item}
                isCompleted={isCompleted}
                activeEnrollment={activeEnrollment}
                isPreselected={isPreselected}
                confirmTarget={confirmDropTarget}
                droppingEnrollmentId={droppingEnrollmentId}
                onSelect={() => handleSelectSection(item)}
                onRemovePreselected={() => handleRemovePreselected(section.id)}
                onRequestDrop={(target) => setConfirmDropTarget(target)}
                onCancelDrop={() => setConfirmDropTarget(null)}
                onConfirmDrop={(enrollmentId, sectionId, subjectName) =>
                  void handleConfirmDrop(enrollmentId, sectionId, subjectName)
                }
              />
            );
          })}
        </div>
      ) : activeTab === 'registered' ? (
        <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center space-y-3">
          <p className="text-sm font-extrabold text-gray-900">
            Aún no tienes materias registradas para el ciclo {CURRENT_CYCLE}.
          </p>
          <p className="text-xs text-gray-600">
            Explora la oferta académica para seleccionar tus materias y confirmar tu carga.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('offer')}
            className="px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-amber-600 text-gray-950 text-xs font-extrabold transition cursor-pointer"
          >
            Ir a Oferta académica
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center text-sm font-semibold text-gray-600">
          No se encontraron secciones que coincidan con tu búsqueda.
        </div>
      )}

      {/* 1. Temporary Preselection Panel */}
      {preselectedSections.length > 0 && (
        <section
          aria-label="Resumen de materias preseleccionadas"
          className="bg-white rounded-2xl border-2 border-[#F59E0B] shadow-md p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-[#F59E0B]" />
              <h2 className="text-lg font-black text-gray-950">
                Preselección actual ({preselectedSections.length} materia
                {preselectedSections.length === 1 ? '' : 's'})
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-950 text-xs font-extrabold border border-amber-300 self-start sm:self-center">
              Total preseleccionado: {totalPreselectedCredits} créditos
            </span>
          </div>

          <div className="divide-y divide-amber-100 border border-amber-200 rounded-xl overflow-hidden bg-amber-50/40">
            {preselectedSections.map(({ section, subject, professor }) => (
              <div
                key={section.id}
                className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-amber-900">{subject.code}</span>
                    <span className="font-black text-gray-950">{subject.name}</span>
                  </div>
                  <p className="text-xs text-gray-600">
                    Sección {section.sectionCode} · NRC {section.nrc} · {professor.fullName} ·{' '}
                    {formatScheduleLabel(section.schedule)} · {section.classroom} ·{' '}
                    {subject.credits} créditos
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isConfirmingRegistration}
                  onClick={() => handleRemovePreselected(section.id)}
                  className="self-start sm:self-center inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-gray-600 hover:text-red-700 hover:bg-red-50 transition cursor-pointer disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Quitar</span>
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-xs text-gray-600">
              Al confirmar, las materias se inscribirán en el ciclo{' '}
              <span className="font-bold text-gray-900">{CURRENT_CYCLE}</span> y se apartará tu
              cupo en cada sección.
            </p>
            <button
              type="button"
              disabled={isConfirmingRegistration}
              onClick={() => void handleConfirmRegistration()}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F59E0B] hover:bg-amber-600 text-gray-950 text-xs sm:text-sm font-extrabold shadow-sm transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isConfirmingRegistration && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isConfirmingRegistration
                  ? 'Confirmando registro...'
                  : 'Confirmar registro para el siguiente semestre'}
              </span>
            </button>
          </div>
        </section>
      )}

      {/* 2. Permanent Confirmed Load Panel */}
      {!isLoading && (
        <section
          aria-label="Carga confirmada para el siguiente semestre"
          className="bg-white rounded-2xl border border-emerald-300 shadow-sm p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-emerald-700 shrink-0" />
              <h2 className="text-base sm:text-lg font-black text-gray-950">
                Estas son las materias que cursarás el siguiente semestre
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold border border-emerald-200">
                {enrolledWithEnrollment.length} materia
                {enrolledWithEnrollment.length === 1 ? '' : 's'}
              </span>
              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-950 text-xs font-extrabold border border-amber-300">
                Total: {totalEnrolledCredits} créditos
              </span>
            </div>
          </div>

          {enrolledWithEnrollment.length > 0 ? (
            <div className="divide-y divide-amber-100 border border-amber-200 rounded-xl overflow-hidden bg-amber-50/30">
              {enrolledWithEnrollment.map(({ enrollment, item }) => {
                const { section, subject, professor } = item;
                return (
                  <div
                    key={enrollment.enrollmentId}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                          {subject.code}
                        </span>
                        <span className="font-black text-sm sm:text-base text-gray-950">
                          {subject.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-gray-800">
                          Sección {section.sectionCode}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800">
                          NRC {section.nrc}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-700">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <User className="w-3.5 h-3.5 text-amber-600" />
                          {professor.fullName}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          {formatScheduleLabel(section.schedule)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <MapPin className="w-3.5 h-3.5 text-amber-600" />
                          {section.classroom}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-amber-900">
                          <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                          {subject.credits} créditos
                        </span>
                      </div>
                    </div>

                    <div className="self-start lg:self-center shrink-0">
                      <DropActionControl
                        source="summary"
                        enrollmentId={enrollment.enrollmentId}
                        sectionId={section.id}
                        subjectName={subject.name}
                        confirmTarget={confirmDropTarget}
                        droppingEnrollmentId={droppingEnrollmentId}
                        onRequestDrop={(target) => setConfirmDropTarget(target)}
                        onCancelDrop={() => setConfirmDropTarget(null)}
                        onConfirmDrop={(eId, sId, name) =>
                          void handleConfirmDrop(eId, sId, name)
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-5 text-center space-y-1.5">
              <p className="text-sm font-extrabold text-gray-900">
                Aún no tienes carga confirmada para el ciclo {CURRENT_CYCLE}.
              </p>
              <p className="text-xs text-gray-600">
                Cuando selecciones materias en la oferta académica y presiones{' '}
                <span className="font-bold text-gray-800">
                  Confirmar registro para el siguiente semestre
                </span>
                , aparecerán aquí automáticamente.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
