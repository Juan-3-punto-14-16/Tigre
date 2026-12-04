import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageSquarePlus,
  Search,
  Star,
  ThumbsUp,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../context/useAuth';
import {
  CURRENT_CYCLE,
  getProfessorsDirectory,
  submitProfessorReview,
  subscribeToProfessorReviews,
  type ProfessorDirectoryItem,
  type ProfessorSubjectInfo,
  type StudentSubjectStatus,
} from '../services/professorsService';

type CycleFilter = 'ALL' | 'CURRENT' | 'PAST_CYCLE';

const INITIAL_VISIBLE_REVIEWS = 3;

const SUBJECT_STATUS_STYLES: Record<
  StudentSubjectStatus,
  { badgeClass: string; badgeSuffix: string; optionSuffix: string }
> = {
  in_progress: {
    badgeClass: 'bg-blue-100 border-blue-200 text-blue-800',
    badgeSuffix: ' · En curso',
    optionSuffix: ' (En curso)',
  },
  completed: {
    badgeClass: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    badgeSuffix: ' · Cursada',
    optionSuffix: ' (Cursada)',
  },
  none: {
    badgeClass: 'bg-amber-50 border-amber-200 text-amber-950',
    badgeSuffix: '',
    optionSuffix: '',
  },
};

function matchesProfessorFilters(
  item: ProfessorDirectoryItem,
  cycleFilter: CycleFilter,
  effectivePastCycle: string,
  onlyMyProfessors: boolean,
): boolean {
  if (cycleFilter === 'CURRENT') {
    return onlyMyProfessors
      ? item.studentCycles.includes(CURRENT_CYCLE)
      : item.teachesCurrentCycle;
  }
  if (cycleFilter === 'PAST_CYCLE') {
    if (!effectivePastCycle) {
      return false;
    }
    return onlyMyProfessors
      ? item.studentCycles.includes(effectivePastCycle)
      : item.pastCycles.includes(effectivePastCycle);
  }
  return onlyMyProfessors ? item.isStudentProfessor : true;
}

function getVisibleSubjectsForFilters(
  item: ProfessorDirectoryItem,
  cycleFilter: CycleFilter,
  effectivePastCycle: string,
  onlyMyProfessors: boolean,
): ProfessorSubjectInfo[] {
  if (cycleFilter === 'CURRENT') {
    return item.subjects.filter((subject) =>
      onlyMyProfessors
        ? subject.studentCycles.includes(CURRENT_CYCLE)
        : subject.inCurrentCycle,
    );
  }
  if (cycleFilter === 'PAST_CYCLE' && effectivePastCycle) {
    return item.subjects.filter((subject) =>
      onlyMyProfessors
        ? subject.studentCycles.includes(effectivePastCycle)
        : subject.cycles.includes(effectivePastCycle),
    );
  }
  if (onlyMyProfessors) {
    return item.subjects.filter((subject) => subject.takenByStudent);
  }
  return item.subjects;
}

function resolveSubjectDisplayStatus(
  subject: ProfessorSubjectInfo,
  cycleFilter: CycleFilter,
  effectivePastCycle: string,
): StudentSubjectStatus {
  if (cycleFilter === 'PAST_CYCLE') {
    return effectivePastCycle && subject.studentCycles.includes(effectivePastCycle)
      ? 'completed'
      : 'none';
  }
  if (cycleFilter === 'CURRENT') {
    if (!subject.studentCycles.includes(CURRENT_CYCLE)) {
      return 'none';
    }
    return subject.studentStatus === 'completed' ? 'completed' : 'in_progress';
  }
  return subject.studentStatus;
}

function getCycleBadge(
  item: ProfessorDirectoryItem,
  cycleFilter: CycleFilter,
  effectivePastCycle: string,
): { label: string; isCurrent: boolean } | null {
  if (cycleFilter === 'PAST_CYCLE' && effectivePastCycle) {
    return { label: `Semestre ${effectivePastCycle}`, isCurrent: false };
  }
  if (item.hasActiveCurrentCycleEnrollment) {
    return { label: 'Ciclo actual', isCurrent: true };
  }
  if (cycleFilter === 'ALL' && !item.teachesCurrentCycle && item.pastCycles.length > 0) {
    return { label: `Semestre ${item.pastCycles[0]}`, isCurrent: false };
  }
  return null;
}

function normalizeSubjectCode(code: string): string {
  return code.trim().toUpperCase();
}

function getEligibleReviewSubjects(item: ProfessorDirectoryItem): ProfessorSubjectInfo[] {
  return item.subjects.filter(
    (subject) => subject.studentStatus === 'completed' && !subject.alreadyReviewedByStudent,
  );
}

function getEvaluateButtonState(item: ProfessorDirectoryItem): {
  canEvaluate: boolean;
  tooltip: string;
  eligibleSubjects: ProfessorSubjectInfo[];
} {
  const completedSubjects = item.subjects.filter(
    (subject) => subject.studentStatus === 'completed',
  );
  const eligibleSubjects = getEligibleReviewSubjects(item);

  if (eligibleSubjects.length > 0) {
    return {
      canEvaluate: true,
      tooltip: 'Evaluar materia cursada con este docente',
      eligibleSubjects,
    };
  }
  if (completedSubjects.length > 0) {
    return {
      canEvaluate: false,
      tooltip: 'Ya evaluaste tus materias cursadas',
      eligibleSubjects,
    };
  }
  if (item.subjects.some((subject) => subject.studentStatus === 'in_progress')) {
    return {
      canEvaluate: false,
      tooltip: 'Disponible al concluir la materia',
      eligibleSubjects,
    };
  }
  return {
    canEvaluate: false,
    tooltip: 'Solo puedes evaluar a docentes con los que hayas concluido una materia',
    eligibleSubjects,
  };
}

function pickDefaultSubjectCode(item: ProfessorDirectoryItem | undefined): string {
  if (!item) {
    return '';
  }
  return getEligibleReviewSubjects(item)[0]?.code ?? '';
}

function getFilterButtonClass(isActive: boolean): string {
  return `px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
    isActive
      ? 'bg-[#F59E0B] text-gray-950 shadow-xs'
      : 'bg-amber-100/70 hover:bg-amber-200 text-amber-950'
  }`;
}

interface ProfessorCardProps {
  item: ProfessorDirectoryItem;
  visibleSubjects: ProfessorSubjectInfo[];
  cycleFilter: CycleFilter;
  effectivePastCycle: string;
  studentId: string;
  isReviewsExpanded: boolean;
  onToggleReviews: (professorId: string) => void;
  onEvaluate: (professorId: string, preferredSubjectCode?: string) => void;
}

function ProfessorCard({
  item,
  visibleSubjects,
  cycleFilter,
  effectivePastCycle,
  studentId,
  isReviewsExpanded,
  onToggleReviews,
  onEvaluate,
}: ProfessorCardProps) {
  const { professor, reviews, isStudentProfessor } = item;
  const cycleBadge = getCycleBadge(item, cycleFilter, effectivePastCycle);
  const evaluateState = getEvaluateButtonState(item);
  const hasMoreReviews = reviews.length > INITIAL_VISIBLE_REVIEWS;
  const visibleReviews =
    isReviewsExpanded || !hasMoreReviews ? reviews : reviews.slice(0, INITIAL_VISIBLE_REVIEWS);

  return (
    <article className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-black text-gray-950">{professor.fullName}</h2>
            {cycleBadge && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                  cycleBadge.isCurrent
                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                    : 'bg-gray-100 text-gray-700 border-gray-300'
                }`}
              >
                {cycleBadge.label}
              </span>
            )}
            {isStudentProfessor && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                Tu docente
              </span>
            )}
          </div>
          <p className="text-xs font-semibold text-gray-500 mt-0.5">Depto. {professor.department}</p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <div className="flex items-center gap-2 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
            <Star className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B]" />
            <span className="text-sm font-black text-gray-950">
              {professor.averageRating.toFixed(1)}
            </span>
            <span className="text-xs text-gray-500">
              ({professor.totalReviews} {professor.totalReviews === 1 ? 'reseña' : 'reseñas'})
            </span>
          </div>

          <button
            type="button"
            disabled={!evaluateState.canEvaluate}
            title={evaluateState.tooltip}
            onClick={() => {
              const eligibleCodeSet = new Set(
                evaluateState.eligibleSubjects.map((subject) => normalizeSubjectCode(subject.code)),
              );
              const preferredSubject =
                visibleSubjects.find((subject) =>
                  eligibleCodeSet.has(normalizeSubjectCode(subject.code)),
                ) ?? evaluateState.eligibleSubjects[0];
              onEvaluate(professor.id, preferredSubject?.code);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
              evaluateState.canEvaluate
                ? 'bg-amber-100/80 hover:bg-amber-200 text-amber-950 cursor-pointer'
                : 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
            }`}
          >
            Evaluar
          </button>
        </div>
      </div>

      {/* Subjects Taught */}
      <div className="flex flex-wrap gap-1.5">
        {visibleSubjects.map((subject) => {
          const displayStatus = resolveSubjectDisplayStatus(
            subject,
            cycleFilter,
            effectivePastCycle,
          );
          const style = SUBJECT_STATUS_STYLES[displayStatus];
          return (
            <span
              key={subject.code}
              className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${style.badgeClass}`}
            >
              {subject.code}
              {subject.name ? ` · ${subject.name}` : ''}
              {style.badgeSuffix}
            </span>
          );
        })}
      </div>

      {/* Student Reviews */}
      <div className="space-y-2.5 pt-2 border-t border-amber-100">
        <p className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
          Reseñas recientes de estudiantes ({reviews.length})
        </p>
        {visibleReviews.length > 0 ? (
          <>
            {visibleReviews.map((review) => {
              const isOwnReview = Boolean(
                studentId.trim() && review.studentId.trim() === studentId.trim(),
              );
              return (
                <div
                  key={review.id}
                  className="bg-amber-50/60 rounded-xl p-3 border border-amber-100 text-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-amber-900">
                        Materia {review.subjectCode} · {review.rating}/5 ★ (Dificultad:{' '}
                        {review.difficulty}/5)
                      </span>
                      {review.wouldTakeAgain && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800 text-[10px] font-extrabold">
                          <ThumbsUp className="w-2.5 h-2.5" />
                          Volvería a cursar
                        </span>
                      )}
                      {isOwnReview && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-950 text-[10px] font-extrabold">
                          Tu reseña
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-gray-500">{review.createdAt}</span>
                  </div>
                  <p className="text-gray-700 leading-relaxed">{review.comment}</p>
                </div>
              );
            })}

            {hasMoreReviews && (
              <button
                type="button"
                onClick={() => onToggleReviews(professor.id)}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800 hover:text-amber-950 transition cursor-pointer pt-1"
              >
                {isReviewsExpanded ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Ver menos</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>Ver más ({reviews.length - INITIAL_VISIBLE_REVIEWS})</span>
                  </>
                )}
              </button>
            )}
          </>
        ) : (
          <p className="text-xs text-gray-500 italic">
            Aún no hay comentarios publicados para este docente. ¡Sé el primero en opinar!
          </p>
        )}
      </div>
    </article>
  );
}

export function ProfessorsPage() {
  const { student } = useAuth();
  const studentId = student?.id ?? '';

  const [professors, setProfessors] = useState<ProfessorDirectoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [cycleFilter, setCycleFilter] = useState<CycleFilter>('ALL');
  const [selectedPastCycle, setSelectedPastCycle] = useState('');
  const [onlyMyProfessors, setOnlyMyProfessors] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedReviewIds, setExpandedReviewIds] = useState<Record<string, boolean>>({});

  // Review Form State
  const [selectedProfessorId, setSelectedProfessorId] = useState('');
  const [selectedSubjectCode, setSelectedSubjectCode] = useState('');
  const [rating, setRating] = useState(5);
  const [difficulty, setDifficulty] = useState(3);
  const [comment, setComment] = useState('');
  const [wouldTakeAgain, setWouldTakeAgain] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [reviewSubmittedNotice, setReviewSubmittedNotice] = useState<string | null>(null);

  const [reloadToken, setReloadToken] = useState(0);

  const applyDirectoryData = useCallback((items: ProfessorDirectoryItem[]) => {
    setProfessors(items);
    setErrorMessage(null);

    const eligibleItems = items.filter((item) => getEligibleReviewSubjects(item).length > 0);
    if (eligibleItems.length === 0) {
      setSelectedProfessorId('');
      setSelectedSubjectCode('');
      return;
    }

    setSelectedProfessorId((prevId) => {
      const existing = eligibleItems.find((item) => item.professor.id === prevId);
      const targetItem = existing ?? eligibleItems[0];
      const eligibleSubjects = getEligibleReviewSubjects(targetItem);
      setSelectedSubjectCode((prevCode) => {
        const matched = prevCode
          ? eligibleSubjects.find(
              (subject) => normalizeSubjectCode(subject.code) === normalizeSubjectCode(prevCode),
            )
          : undefined;
        return matched?.code ?? pickDefaultSubjectCode(targetItem);
      });
      return targetItem.professor.id;
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    getProfessorsDirectory(studentId || undefined)
      .then((items) => {
        if (!cancelled) {
          applyDirectoryData(items);
        }
      })
      .catch((error) => {
        console.error('[ProfessorsPage] Error loading professors directory:', error);
        if (!cancelled) {
          setErrorMessage(
            'No se pudo cargar el directorio de profesores y reseñas desde Supabase.',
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
  }, [studentId, reloadToken, applyDirectoryData]);

  useEffect(() => {
    const unsubscribe = subscribeToProfessorReviews(() => {
      void getProfessorsDirectory(studentId || undefined)
        .then((items) => {
          applyDirectoryData(items);
        })
        .catch((error) => {
          console.error('[ProfessorsPage] Error refreshing professors directory:', error);
        });
    });
    return unsubscribe;
  }, [studentId, applyDirectoryData]);

  const handleRetry = () => {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadToken((count) => count + 1);
  };

  const toggleReviewsExpanded = (professorId: string) => {
    setExpandedReviewIds((prev) => ({
      ...prev,
      [professorId]: !prev[professorId],
    }));
  };

  const availablePastCycles = useMemo(() => {
    const cyclesSet = new Set<string>();
    for (const item of professors) {
      for (const cycle of item.pastCycles) {
        cyclesSet.add(cycle);
      }
    }
    return Array.from(cyclesSet).sort((a, b) => b.localeCompare(a, 'es'));
  }, [professors]);

  const effectivePastCycle = useMemo(() => {
    if (cycleFilter !== 'PAST_CYCLE' || !selectedPastCycle) {
      return '';
    }
    return availablePastCycles.includes(selectedPastCycle) ? selectedPastCycle : '';
  }, [availablePastCycles, cycleFilter, selectedPastCycle]);

  const filteredProfessors = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return professors
      .filter((item) =>
        matchesProfessorFilters(item, cycleFilter, effectivePastCycle, onlyMyProfessors),
      )
      .map((item) => ({
        item,
        visibleSubjects: getVisibleSubjectsForFilters(
          item,
          cycleFilter,
          effectivePastCycle,
          onlyMyProfessors,
        ),
      }))
      .filter(({ item, visibleSubjects }) => {
        if ((cycleFilter !== 'ALL' || onlyMyProfessors) && visibleSubjects.length === 0) {
          return false;
        }

        if (!query) {
          return true;
        }

        return (
          item.professor.fullName.toLowerCase().includes(query) ||
          item.professor.department.toLowerCase().includes(query) ||
          visibleSubjects.some(
            (subject) =>
              subject.code.toLowerCase().includes(query) ||
              (subject.name?.toLowerCase().includes(query) ?? false),
          )
        );
      });
  }, [professors, cycleFilter, effectivePastCycle, onlyMyProfessors, searchQuery]);

  const eligibleProfessors = useMemo(
    () => professors.filter((item) => getEligibleReviewSubjects(item).length > 0),
    [professors],
  );

  const selectedProfessorItem = useMemo(
    () =>
      eligibleProfessors.find((item) => item.professor.id === selectedProfessorId) ??
      eligibleProfessors[0],
    [eligibleProfessors, selectedProfessorId],
  );

  const eligibleSubjectsForSelected = useMemo(
    () => (selectedProfessorItem ? getEligibleReviewSubjects(selectedProfessorItem) : []),
    [selectedProfessorItem],
  );

  const effectiveSubjectCode = useMemo(() => {
    if (eligibleSubjectsForSelected.length === 0) {
      return '';
    }
    const matched = eligibleSubjectsForSelected.find(
      (subject) => normalizeSubjectCode(subject.code) === normalizeSubjectCode(selectedSubjectCode),
    );
    return matched?.code ?? eligibleSubjectsForSelected[0].code;
  }, [eligibleSubjectsForSelected, selectedSubjectCode]);

  const handleProfessorChange = (newId: string, preferredSubjectCode?: string) => {
    const targetItem = eligibleProfessors.find((item) => item.professor.id === newId);
    if (!targetItem) {
      return;
    }

    const eligibleSubjects = getEligibleReviewSubjects(targetItem);
    setSelectedProfessorId(targetItem.professor.id);
    const matchedPreferred = preferredSubjectCode
      ? eligibleSubjects.find(
          (subject) =>
            normalizeSubjectCode(subject.code) === normalizeSubjectCode(preferredSubjectCode),
        )?.code
      : undefined;
    setSelectedSubjectCode(matchedPreferred ?? pickDefaultSubjectCode(targetItem));
    setFormError(null);
    setReviewSubmittedNotice(null);
  };

  const handleReviewSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setReviewSubmittedNotice(null);

    if (!studentId) {
      setFormError('Debes iniciar sesión con tu código de estudiante para publicar una reseña.');
      return;
    }

    if (!selectedProfessorItem || eligibleSubjectsForSelected.length === 0) {
      setFormError(
        'Solo puedes evaluar a docentes con los que hayas concluido una materia pendiente de reseñar.',
      );
      return;
    }

    if (
      !effectiveSubjectCode ||
      !eligibleSubjectsForSelected.some(
        (subject) =>
          normalizeSubjectCode(subject.code) === normalizeSubjectCode(effectiveSubjectCode),
      )
    ) {
      setFormError('Selecciona una materia cursada pendiente de evaluar.');
      return;
    }

    if (comment.trim().length < 5) {
      setFormError('Escribe un comentario de al menos 5 caracteres sobre tu experiencia.');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await submitProfessorReview({
        professorId: selectedProfessorItem.professor.id,
        studentId,
        subjectCode: effectiveSubjectCode,
        rating,
        difficulty,
        comment,
        wouldTakeAgain,
      });

      const submittedUpperCode = normalizeSubjectCode(result.review.subjectCode);
      setProfessors((prev) =>
        prev.map((item) => {
          if (item.professor.id !== selectedProfessorItem.professor.id) {
            return item;
          }
          const updatedReviews = [
            result.review,
            ...item.reviews.filter((r) => r.id !== result.review.id),
          ];
          return {
            ...item,
            professor: {
              ...item.professor,
              averageRating: result.updatedAverageRating,
              totalReviews: result.updatedTotalReviews,
            },
            subjects: item.subjects.map((subject) =>
              normalizeSubjectCode(subject.code) === submittedUpperCode
                ? { ...subject, alreadyReviewedByStudent: true }
                : subject,
            ),
            reviews: updatedReviews,
          };
        }),
      );

      setReviewSubmittedNotice(
        `¡Reseña publicada! Tu evaluación de ${rating}★ para ${selectedProfessorItem.professor.fullName} se guardó en Supabase.`,
      );
      setComment('');
      setRating(5);
      setDifficulty(3);
      setWouldTakeAgain(true);
    } catch (error) {
      console.error('[ProfessorsPage] Error submitting review:', error);
      setFormError(
        error instanceof Error
          ? error.message
          : 'No se pudo guardar tu reseña en Supabase. Inténtalo de nuevo.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#F59E0B]" />
              <h1 className="text-xl sm:text-2xl font-black text-gray-950">Profesores</h1>
            </div>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              Consulta docentes de este ciclo y anteriores, revisa sus calificaciones y publica tu
              reseña en tiempo real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'ALL', label: 'Todos' },
                { key: 'CURRENT', label: `Semestre ${CURRENT_CYCLE}` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setCycleFilter(tab.key);
                  setSelectedPastCycle('');
                }}
                className={getFilterButtonClass(cycleFilter === tab.key)}
              >
                {tab.label}
              </button>
            ))}

            <select
              aria-label="Filtrar por semestre pasado"
              value={effectivePastCycle}
              disabled={availablePastCycles.length === 0}
              onChange={(event) => {
                const cycle = event.target.value;
                setSelectedPastCycle(cycle);
                setCycleFilter(cycle ? 'PAST_CYCLE' : 'ALL');
              }}
              className={`${getFilterButtonClass(cycleFilter === 'PAST_CYCLE' && Boolean(effectivePastCycle))} focus:outline-none focus:ring-2 focus:ring-[#F59E0B] disabled:opacity-60`}
            >
              <option value="" className="bg-white text-gray-950">
                Semestres pasados
              </option>
              {availablePastCycles.map((cycle) => (
                <option key={cycle} value={cycle} className="bg-white text-gray-950">
                  Semestre {cycle}
                </option>
              ))}
            </select>

            <span
              aria-hidden="true"
              className="hidden sm:inline-block h-5 w-px bg-amber-200 mx-0.5"
            />

            <button
              type="button"
              aria-pressed={onlyMyProfessors}
              onClick={() => setOnlyMyProfessors((prev) => !prev)}
              className={getFilterButtonClass(onlyMyProfessors)}
            >
              Mis docentes
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Buscar profesor, departamento, clave o nombre de materia..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B] focus:bg-white"
          />
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <p className="text-xs sm:text-sm font-semibold text-red-800">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold transition cursor-pointer self-start sm:self-center"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Main Content Grid: Professors List + Live Review Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Professors Cards */}
        <div className="lg:col-span-8 space-y-4">
          {isLoading ? (
            <div className="bg-white rounded-2xl border border-amber-200 p-10 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-7 h-7 text-[#F59E0B] animate-spin" />
              <p className="text-sm font-bold text-gray-700">
                Consultando profesores y reseñas en Supabase...
              </p>
            </div>
          ) : filteredProfessors.length === 0 ? (
            <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center space-y-2">
              <UserCheck className="w-8 h-8 text-[#F59E0B] mx-auto" />
              <p className="text-sm font-bold text-gray-900">
                No se encontraron docentes con los filtros actuales.
              </p>
              <p className="text-xs text-gray-600">
                Prueba con otra búsqueda o cambia el filtro de ciclo académico.
              </p>
            </div>
          ) : (
            filteredProfessors.map(({ item, visibleSubjects }) => (
              <ProfessorCard
                key={item.professor.id}
                item={item}
                visibleSubjects={visibleSubjects}
                cycleFilter={cycleFilter}
                effectivePastCycle={effectivePastCycle}
                studentId={studentId}
                isReviewsExpanded={Boolean(expandedReviewIds[item.professor.id])}
                onToggleReviews={toggleReviewsExpanded}
                onEvaluate={handleProfessorChange}
              />
            ))
          )}
        </div>

        {/* Review Submission Form */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-amber-200 p-5 shadow-sm lg:sticky lg:top-20">
          <div className="flex items-center gap-2 mb-3">
            <MessageSquarePlus className="w-5 h-5 text-[#F59E0B]" />
            <h2 className="text-base font-black text-gray-950">Escribir una reseña</h2>
          </div>
          <p className="text-xs text-gray-600 mb-4">
            Comparte tu experiencia con docentes con los que ya hayas concluido una materia (una
            reseña por profesor y materia). Tu calificación se guardará en la base de datos y
            actualizará el promedio al instante.
          </p>

          {formError && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {reviewSubmittedNotice && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{reviewSubmittedNotice}</span>
            </div>
          )}

          <form onSubmit={handleReviewSubmit} className="space-y-3.5 text-xs">
            <div>
              <label htmlFor="review-prof" className="block font-bold text-gray-700 mb-1">
                Profesor
              </label>
              <select
                id="review-prof"
                value={selectedProfessorItem?.professor.id ?? ''}
                onChange={(event) => handleProfessorChange(event.target.value)}
                disabled={isLoading || isSubmitting || eligibleProfessors.length === 0}
                className="w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200 font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] disabled:opacity-60"
              >
                {eligibleProfessors.length > 0 ? (
                  eligibleProfessors.map((item) => (
                    <option key={item.professor.id} value={item.professor.id}>
                      {item.professor.fullName}
                    </option>
                  ))
                ) : (
                  <option value="">Sin materias cursadas pendientes de evaluar</option>
                )}
              </select>
              {!isLoading && eligibleProfessors.length === 0 && (
                <p className="mt-1 text-[11px] text-amber-800 font-semibold">
                  Solo puedes evaluar a docentes con los que tengas al menos una materia cursada
                  pendiente de reseñar.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="review-subject" className="block font-bold text-gray-700 mb-1">
                Materia cursada
              </label>
              <select
                id="review-subject"
                value={effectiveSubjectCode}
                onChange={(event) => setSelectedSubjectCode(event.target.value)}
                disabled={
                  isLoading ||
                  isSubmitting ||
                  !selectedProfessorItem ||
                  eligibleSubjectsForSelected.length === 0
                }
                className="w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200 font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] disabled:opacity-60"
              >
                {eligibleSubjectsForSelected.length > 0 ? (
                  eligibleSubjectsForSelected.map((subject) => (
                    <option key={subject.code} value={subject.code}>
                      {subject.code}
                      {subject.name ? ` · ${subject.name}` : ''}
                      {SUBJECT_STATUS_STYLES[subject.studentStatus].optionSuffix}
                    </option>
                  ))
                ) : (
                  <option value="">Sin materias cursadas pendientes</option>
                )}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Calificación ({rating}/5)
                </label>
                <div className="flex items-center gap-1 py-1">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      disabled={isSubmitting || eligibleProfessors.length === 0}
                      onClick={() => setRating(value)}
                      aria-label={`Calificar ${value} estrellas`}
                      className="cursor-pointer disabled:opacity-60"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          value <= rating ? 'text-[#F59E0B] fill-[#F59E0B]' : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="review-difficulty" className="block font-bold text-gray-700 mb-1">
                  Dificultad ({difficulty}/5)
                </label>
                <input
                  id="review-difficulty"
                  type="range"
                  min={1}
                  max={5}
                  value={difficulty}
                  disabled={isSubmitting || eligibleProfessors.length === 0}
                  onChange={(event) => setDifficulty(Number(event.target.value))}
                  className="w-full accent-[#F59E0B] mt-1.5"
                />
              </div>
            </div>

            <div>
              <label htmlFor="review-comment" className="block font-bold text-gray-700 mb-1">
                Comentario
              </label>
              <textarea
                id="review-comment"
                rows={3}
                value={comment}
                disabled={isSubmitting || eligibleProfessors.length === 0}
                onChange={(event) => setComment(event.target.value)}
                placeholder="¿Cómo evalúa, explica o deja proyectos?"
                className="w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200 text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] disabled:opacity-60"
              />
            </div>

            <label className="flex items-center gap-2 font-bold text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={wouldTakeAgain}
                disabled={isSubmitting || eligibleProfessors.length === 0}
                onChange={(event) => setWouldTakeAgain(event.target.checked)}
                className="accent-[#F59E0B] w-4 h-4"
              />
              <span>¿Volverías a cursar con este profesor?</span>
            </label>

            <button
              type="submit"
              disabled={
                isLoading ||
                isSubmitting ||
                !selectedProfessorItem ||
                eligibleSubjectsForSelected.length === 0 ||
                !effectiveSubjectCode
              }
              className="w-full py-2.5 rounded-xl bg-[#F59E0B] hover:bg-amber-600 text-gray-950 font-extrabold text-sm shadow-sm transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Publicando reseña...</span>
                </>
              ) : (
                <span>Publicar reseña</span>
              )}
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
