import {
  AlertCircle,
  CheckCircle2,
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
} from '../services/professorsService';

type SemesterScope = 'ALL' | 'CURRENT' | 'PAST_CYCLE' | 'MINE';

function getVisibleSubjectsForScope(
  item: ProfessorDirectoryItem,
  scope: SemesterScope,
  selectedPastCycle: string,
): ProfessorSubjectInfo[] {
  if (scope === 'CURRENT') {
    return item.subjects.filter((subject) => subject.inCurrentCycle);
  }
  if (scope === 'PAST_CYCLE' && selectedPastCycle) {
    return item.subjects.filter((subject) => subject.cycles.includes(selectedPastCycle));
  }
  if (scope === 'MINE') {
    return item.subjects.filter((subject) => subject.takenByStudent);
  }
  return item.subjects;
}

function pickDefaultSubjectCode(item: ProfessorDirectoryItem | undefined): string {
  if (!item || item.subjects.length === 0) {
    return '';
  }
  const studentSubject = item.subjects.find((subject) => subject.takenByStudent);
  return studentSubject?.code ?? item.subjects[0].code;
}

export function ProfessorsPage() {
  const { student } = useAuth();
  const studentId = student?.id ?? '';

  const [professors, setProfessors] = useState<ProfessorDirectoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [scope, setScope] = useState<SemesterScope>('ALL');
  const [selectedPastCycle, setSelectedPastCycle] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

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

    if (items.length > 0) {
      setSelectedProfessorId((prevId) => {
        const existing = items.find((item) => item.professor.id === prevId);
        const targetItem = existing ?? items[0];
        setSelectedSubjectCode((prevCode) => {
          if (prevCode && targetItem.subjects.some((subject) => subject.code === prevCode)) {
            return prevCode;
          }
          return pickDefaultSubjectCode(targetItem);
        });
        return targetItem.professor.id;
      });
    }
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
    if (scope !== 'PAST_CYCLE' || !selectedPastCycle) {
      return '';
    }
    return availablePastCycles.includes(selectedPastCycle) ? selectedPastCycle : '';
  }, [availablePastCycles, scope, selectedPastCycle]);

  const filteredProfessors = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return professors
      .filter((item) => {
        if (scope === 'CURRENT') return item.teachesCurrentCycle;
        if (scope === 'PAST_CYCLE') {
          return effectivePastCycle ? item.pastCycles.includes(effectivePastCycle) : false;
        }
        if (scope === 'MINE') return item.isStudentProfessor;
        return true;
      })
      .map((item) => ({
        item,
        visibleSubjects: getVisibleSubjectsForScope(item, scope, effectivePastCycle),
      }))
      .filter(({ item, visibleSubjects }) => {
        if (scope !== 'ALL' && visibleSubjects.length === 0) {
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
  }, [professors, scope, effectivePastCycle, searchQuery]);

  const selectedProfessorItem = useMemo(
    () => professors.find((item) => item.professor.id === selectedProfessorId) ?? professors[0],
    [professors, selectedProfessorId],
  );

  const effectiveSubjectCode = useMemo(() => {
    if (!selectedProfessorItem) {
      return '';
    }
    const stillValid = selectedProfessorItem.subjects.some(
      (subject) => subject.code === selectedSubjectCode,
    );
    return stillValid ? selectedSubjectCode : pickDefaultSubjectCode(selectedProfessorItem);
  }, [selectedProfessorItem, selectedSubjectCode]);

  const handleProfessorChange = (newId: string, preferredSubjectCode?: string) => {
    setSelectedProfessorId(newId);
    const targetItem = professors.find((item) => item.professor.id === newId);
    const hasPreferred =
      preferredSubjectCode &&
      targetItem?.subjects.some((subject) => subject.code === preferredSubjectCode);
    setSelectedSubjectCode(
      hasPreferred ? preferredSubjectCode : pickDefaultSubjectCode(targetItem),
    );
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

    if (!selectedProfessorItem) {
      setFormError('Selecciona un profesor válido.');
      return;
    }

    if (!effectiveSubjectCode) {
      setFormError('Selecciona una materia impartida por el profesor.');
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

      setProfessors((prev) =>
        prev.map((item) => {
          if (item.professor.id !== selectedProfessorItem.professor.id) {
            return item;
          }
          return {
            ...item,
            professor: {
              ...item.professor,
              averageRating: result.updatedAverageRating,
              totalReviews: result.updatedTotalReviews,
            },
            reviews: [result.review, ...item.reviews.filter((r) => r.id !== result.review.id)],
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
                  setScope(tab.key);
                  setSelectedPastCycle('');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  scope === tab.key
                    ? 'bg-[#F59E0B] text-gray-950 shadow-xs'
                    : 'bg-amber-100/70 hover:bg-amber-200 text-amber-950'
                }`}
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
                setScope(cycle ? 'PAST_CYCLE' : 'ALL');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#F59E0B] disabled:opacity-60 ${
                scope === 'PAST_CYCLE' && effectivePastCycle
                  ? 'bg-[#F59E0B] text-gray-950 shadow-xs'
                  : 'bg-amber-100/70 hover:bg-amber-200 text-amber-950'
              }`}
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

            <button
              type="button"
              onClick={() => {
                setScope('MINE');
                setSelectedPastCycle('');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                scope === 'MINE'
                  ? 'bg-[#F59E0B] text-gray-950 shadow-xs'
                  : 'bg-amber-100/70 hover:bg-amber-200 text-amber-950'
              }`}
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
            filteredProfessors.map(({ item, visibleSubjects }) => {
              const { professor, reviews, teachesCurrentCycle, isStudentProfessor } = item;

              return (
                <article
                  key={professor.id}
                  className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-black text-gray-950">{professor.fullName}</h2>
                        {teachesCurrentCycle && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                            Ciclo actual
                          </span>
                        )}
                        {isStudentProfessor && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            Tu docente
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-gray-500 mt-0.5">
                        Depto. {professor.department}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-start">
                      <div className="flex items-center gap-2 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
                        <Star className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B]" />
                        <span className="text-sm font-black text-gray-950">
                          {professor.averageRating.toFixed(1)}
                        </span>
                        <span className="text-xs text-gray-500">
                          ({professor.totalReviews}{' '}
                          {professor.totalReviews === 1 ? 'reseña' : 'reseñas'})
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleProfessorChange(professor.id, visibleSubjects[0]?.code)
                        }
                        className="px-3 py-1.5 rounded-xl bg-amber-100/80 hover:bg-amber-200 text-amber-950 text-xs font-extrabold transition cursor-pointer"
                      >
                        Evaluar
                      </button>
                    </div>
                  </div>

                  {/* Subjects Taught */}
                  <div className="flex flex-wrap gap-1.5">
                    {visibleSubjects.map((subject) => (
                      <span
                        key={subject.code}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${
                          subject.takenByStudent
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-amber-50 border-amber-200 text-amber-950'
                        }`}
                      >
                        {subject.code}
                        {subject.name ? ` · ${subject.name}` : ''}
                        {subject.takenByStudent ? ' · Cursada' : ''}
                      </span>
                    ))}
                  </div>

                  {/* Student Reviews */}
                  <div className="space-y-2.5 pt-2 border-t border-amber-100">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                      Reseñas recientes de estudiantes ({reviews.length})
                    </p>
                    {reviews.length > 0 ? (
                      reviews.map((review) => {
                        const isOwnReview = Boolean(studentId && review.studentId === studentId);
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
                      })
                    ) : (
                      <p className="text-xs text-gray-500 italic">
                        Aún no hay comentarios publicados para este docente. ¡Sé el primero en
                        opinar!
                      </p>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Review Submission Form */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-amber-200 p-5 shadow-sm lg:sticky lg:top-20">
          <div className="flex items-center gap-2 mb-3">
            <MessageSquarePlus className="w-5 h-5 text-[#F59E0B]" />
            <h2 className="text-base font-black text-gray-950">Escribir una reseña</h2>
          </div>
          <p className="text-xs text-gray-600 mb-4">
            Comparte tu experiencia con el docente. Tu calificación se guardará en la base de datos
            y actualizará el promedio al instante.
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
                disabled={isLoading || isSubmitting || professors.length === 0}
                className="w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200 font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] disabled:opacity-60"
              >
                {professors.map((item) => (
                  <option key={item.professor.id} value={item.professor.id}>
                    {item.professor.fullName}
                  </option>
                ))}
              </select>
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
                  selectedProfessorItem.subjects.length === 0
                }
                className="w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200 font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] disabled:opacity-60"
              >
                {(selectedProfessorItem?.subjects ?? []).map((subject) => (
                  <option key={subject.code} value={subject.code}>
                    {subject.code}
                    {subject.name ? ` · ${subject.name}` : ''}
                    {subject.takenByStudent ? ' (Cursada)' : ''}
                  </option>
                ))}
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
                      disabled={isSubmitting}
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
                  disabled={isSubmitting}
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
                disabled={isSubmitting}
                onChange={(event) => setComment(event.target.value)}
                placeholder="¿Cómo evalúa, explica o deja proyectos?"
                className="w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200 text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] disabled:opacity-60"
              />
            </div>

            <label className="flex items-center gap-2 font-bold text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={wouldTakeAgain}
                disabled={isSubmitting}
                onChange={(event) => setWouldTakeAgain(event.target.checked)}
                className="accent-[#F59E0B] w-4 h-4"
              />
              <span>¿Volverías a cursar con este profesor?</span>
            </label>

            <button
              type="submit"
              disabled={isLoading || isSubmitting || !selectedProfessorItem || !effectiveSubjectCode}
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
