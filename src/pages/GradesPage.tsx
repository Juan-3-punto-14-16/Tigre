import {
  AlertCircle,
  Award,
  BookCheck,
  Calendar,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/useAuth';
import {
  CURRENT_CYCLE,
  calculateGradesSummary,
  getStudentGrades,
  groupGradesByCycle,
  isGradeInProgress,
  type CycleGradesGroup,
  type StudentGradeItem,
} from '../services/gradesService';
import type { GradeRecord, GradeType } from '../types';

const GRADE_TYPE_LABELS: Record<GradeType, string> = {
  ordinary: 'Ordinario',
  extraordinary: 'Extraordinario',
  accredited: 'Acreditado',
};

function GradeStatusBadge({ grade }: { grade: GradeRecord }) {
  if (isGradeInProgress(grade)) {
    return (
      <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
        En curso
      </span>
    );
  }

  if (grade.passed) {
    return (
      <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800">
        Aprobada
      </span>
    );
  }

  return (
    <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-extrabold bg-red-100 text-red-700">
      No aprobada
    </span>
  );
}

function formatCycleStatusSummary(group: CycleGradesGroup): string {
  const parts: string[] = [];
  if (group.passedCount > 0) {
    parts.push(`${group.passedCount} aprobada${group.passedCount === 1 ? '' : 's'}`);
  }
  if (group.failedCount > 0) {
    parts.push(`${group.failedCount} no aprobada${group.failedCount === 1 ? '' : 's'}`);
  }
  if (group.inProgressCount > 0) {
    parts.push(`${group.inProgressCount} en curso`);
  }
  return parts.join(' · ');
}

function CycleGradesSection({ group }: { group: CycleGradesGroup }) {
  const isCurrentCycle = group.cycle === CURRENT_CYCLE;
  const statusSummary = formatCycleStatusSummary(group);

  return (
    <section className="space-y-3">
      {/* Cycle Header with Automatic Cycle Average */}
      <div className="bg-amber-50/90 border border-amber-200 rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Calendar className="w-4 h-4 text-[#F59E0B]" />
            <h2 className="text-base sm:text-lg font-black text-gray-950">
              Ciclo {group.cycle}
            </h2>
            {isCurrentCycle && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#F59E0B] text-gray-950">
                Actual
              </span>
            )}
          </div>
          <p className="text-xs text-gray-600 font-semibold">
            {group.items.length} materia{group.items.length === 1 ? '' : 's'} ·{' '}
            {group.totalCredits} créditos
            {statusSummary ? ` · ${statusSummary}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          {group.average !== null ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-amber-300 text-xs sm:text-sm font-extrabold text-gray-950 shadow-xs">
              <TrendingUp className="w-4 h-4 text-[#F59E0B]" />
              <span>Promedio del ciclo: {group.average.toFixed(2)}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-100 border border-amber-300 text-xs font-extrabold text-amber-900">
              <Clock3 className="w-3.5 h-3.5" />
              <span>En curso</span>
            </span>
          )}
        </div>
      </div>

      {/* Desktop Grades Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F59E0B] text-gray-950 text-xs font-extrabold uppercase tracking-wider">
              <th className="py-3.5 px-4">Clave</th>
              <th className="py-3.5 px-4">Materia</th>
              <th className="py-3.5 px-4 text-center">Créditos</th>
              <th className="py-3.5 px-4">Tipo</th>
              <th className="py-3.5 px-4 text-center">Calificación</th>
              <th className="py-3.5 px-4 text-center">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-100 text-sm">
            {group.items.map(({ grade, section, subject, professor }) => {
              const inProgress = isGradeInProgress(grade);
              return (
                <tr key={grade.id} className="hover:bg-amber-50/50 transition">
                  <td className="py-3.5 px-4 font-extrabold text-amber-900">
                    {subject.code}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-gray-950">{subject.name}</p>
                    <p className="text-xs text-gray-500">
                      Sección {section.sectionCode} · {professor.fullName}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-center font-bold text-gray-800">
                    {subject.credits}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-gray-600">
                    {GRADE_TYPE_LABELS[grade.gradeType]}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {grade.score === null ? (
                      <span className="text-xs font-bold text-amber-700">
                        {inProgress ? '—' : 'AC'}
                      </span>
                    ) : (
                      <span
                        className={`text-base font-black ${
                          grade.passed ? 'text-gray-950' : 'text-red-700'
                        }`}
                      >
                        {grade.score}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <GradeStatusBadge grade={grade} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Grades Cards */}
      <div className="md:hidden space-y-3">
        {group.items.map(({ grade, section, subject, professor }) => {
          const inProgress = isGradeInProgress(grade);
          return (
            <article
              key={grade.id}
              className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900">
                  {subject.code} · {section.cycle}
                </span>
                <GradeStatusBadge grade={grade} />
              </div>

              <h3 className="text-sm font-extrabold text-gray-950">{subject.name}</h3>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-amber-100 text-xs text-gray-600">
                <span>
                  Sección {section.sectionCode} · {professor.fullName} · {subject.credits} cr. ·{' '}
                  {GRADE_TYPE_LABELS[grade.gradeType]}
                </span>
                {!inProgress && (
                  <span
                    className={`font-black text-sm shrink-0 ${
                      grade.passed ? 'text-gray-950' : 'text-red-700'
                    }`}
                  >
                    {grade.score ?? 'AC'}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function GradesErrorBanner({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="alert"
      className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
        <p className="text-xs sm:text-sm font-semibold text-red-800">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold transition cursor-pointer self-start sm:self-center"
      >
        Reintentar
      </button>
    </div>
  );
}

function GradesStatusCard({
  variant,
  title,
  description,
}: {
  variant: 'loading' | 'empty';
  title: string;
  description?: string;
}) {
  const isLoading = variant === 'loading';

  return (
    <div
      className={`bg-white rounded-2xl border border-amber-200 text-center ${
        isLoading ? 'p-10 flex flex-col items-center justify-center gap-3' : 'p-8 space-y-2'
      }`}
    >
      {isLoading ? (
        <Loader2 className="w-7 h-7 text-[#F59E0B] animate-spin" />
      ) : (
        <GraduationCap className="w-8 h-8 text-[#F59E0B] mx-auto" />
      )}
      <p className={`text-sm font-bold ${isLoading ? 'text-gray-700' : 'text-gray-900'}`}>
        {title}
      </p>
      {description && <p className="text-xs text-gray-600">{description}</p>}
    </div>
  );
}

function GradesContent({
  isLoading,
  visibleGroups,
}: {
  isLoading: boolean;
  visibleGroups: CycleGradesGroup[];
}) {
  if (isLoading) {
    return (
      <GradesStatusCard
        variant="loading"
        title="Consultando tu historial de calificaciones..."
      />
    );
  }

  if (visibleGroups.length === 0) {
    return (
      <GradesStatusCard
        variant="empty"
        title="No hay calificaciones registradas para mostrar."
        description="Cuando inscribas materias o se publiquen tus evaluaciones, aparecerán aquí agrupadas por ciclo."
      />
    );
  }

  return (
    <div className="space-y-6">
      {visibleGroups.map((group) => (
        <CycleGradesSection key={group.cycle} group={group} />
      ))}
    </div>
  );
}

function useStudentGrades(studentId: string | null) {
  const [allGrades, setAllGrades] = useState<StudentGradeItem[]>([]);
  const [isLoading, setIsLoading] = useState(() => Boolean(studentId));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!studentId) {
      return;
    }

    let active = true;

    const loadGrades = async () => {
      try {
        const records = await getStudentGrades(studentId);
        if (active) {
          setAllGrades(records);
          setErrorMessage(null);
        }
      } catch {
        if (active) {
          setErrorMessage(
            'No se pudo cargar tu historial de calificaciones desde la base de datos.',
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadGrades();

    return () => {
      active = false;
    };
  }, [studentId, reloadToken]);

  const handleRetry = () => {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadToken((count) => count + 1);
  };

  return { allGrades, isLoading, errorMessage, handleRetry };
}

export function GradesPage() {
  const { student } = useAuth();
  const studentId = student?.id ?? null;

  const { allGrades, isLoading, errorMessage, handleRetry } = useStudentGrades(studentId);
  const [selectedCycle, setSelectedCycle] = useState('ALL');

  const allCycleGroups = useMemo(() => groupGradesByCycle(allGrades), [allGrades]);

  const cycleOptions = useMemo(() => {
    const options = [{ value: 'ALL', label: 'Todos los ciclos' }];
    for (const group of allCycleGroups) {
      options.push({
        value: group.cycle,
        label: group.cycle === CURRENT_CYCLE ? `${group.cycle} (Actual)` : group.cycle,
      });
    }
    return options;
  }, [allCycleGroups]);

  const effectiveSelectedCycle = useMemo(() => {
    if (selectedCycle === 'ALL') {
      return 'ALL';
    }
    const exists = allCycleGroups.some((group) => group.cycle === selectedCycle);
    return exists ? selectedCycle : 'ALL';
  }, [allCycleGroups, selectedCycle]);

  const visibleGroups = useMemo(() => {
    if (effectiveSelectedCycle === 'ALL') {
      return allCycleGroups;
    }
    return allCycleGroups.filter((group) => group.cycle === effectiveSelectedCycle);
  }, [allCycleGroups, effectiveSelectedCycle]);

  const overallSummary = useMemo(() => calculateGradesSummary(allGrades), [allGrades]);

  const overallAverageLabel =
    overallSummary.overallAverage !== null
      ? overallSummary.overallAverage.toFixed(2)
      : (student?.gpa ?? 0).toFixed(2);

  const focusedCycleGroup = useMemo(() => {
    if (effectiveSelectedCycle !== 'ALL') {
      return visibleGroups[0] ?? null;
    }
    return allCycleGroups.find((group) => group.average !== null) ?? null;
  }, [allCycleGroups, effectiveSelectedCycle, visibleGroups]);

  return (
    <div className="space-y-6">
      {/* Header & Cycle Selector */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#F59E0B]" />
            <h1 className="text-xl sm:text-2xl font-black text-gray-950">Calificaciones</h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Historial académico y materias en curso del ciclo {CURRENT_CYCLE}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="grade-cycle-select"
            className="text-xs font-bold text-gray-700 whitespace-nowrap"
          >
            Ciclo escolar:
          </label>
          <select
            id="grade-cycle-select"
            value={effectiveSelectedCycle}
            onChange={(event) => setSelectedCycle(event.target.value)}
            disabled={isLoading || allCycleGroups.length === 0}
            className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-xs sm:text-sm font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] disabled:opacity-60"
          >
            {cycleOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <GradesErrorBanner message={errorMessage} onRetry={handleRetry} />

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#F59E0B]/20 flex items-center justify-center text-amber-800 shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase">Promedio general</p>
            <p className="text-2xl font-black text-gray-950">{overallAverageLabel}</p>
            <p className="text-[11px] font-semibold text-gray-500">
              {overallSummary.gradedCount} evaluadas
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center text-amber-800 shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase">
              {focusedCycleGroup ? `Promedio ${focusedCycleGroup.cycle}` : 'Promedio del ciclo'}
            </p>
            <p className="text-2xl font-black text-gray-950">
              {focusedCycleGroup?.average !== null && focusedCycleGroup?.average !== undefined
                ? focusedCycleGroup.average.toFixed(2)
                : '—'}
            </p>
            <p className="text-[11px] font-semibold text-gray-500">
              {focusedCycleGroup
                ? focusedCycleGroup.average !== null
                  ? `${focusedCycleGroup.gradedCount} evaluadas en el ciclo`
                  : 'Ciclo en curso'
                : 'Sin evaluaciones'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <BookCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase">Créditos acumulados</p>
            <p className="text-2xl font-black text-gray-950">
              {student?.creditsEarned ?? 0}
              <span className="text-sm font-bold text-gray-500">
                /{student?.totalCredits ?? 0}
              </span>
            </p>
            <p className="text-[11px] font-semibold text-gray-500 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>{overallSummary.passedCount} materias aprobadas</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
            <Clock3 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase">Materias en curso</p>
            <p className="text-2xl font-black text-gray-950">
              {overallSummary.inProgressCount}
            </p>
            <p className="text-[11px] font-semibold text-gray-500">Ciclo {CURRENT_CYCLE}</p>
          </div>
        </div>
      </div>

      <GradesContent isLoading={isLoading} visibleGroups={visibleGroups} />
    </div>
  );
}
