import { CheckCircle2, MessageSquarePlus, Search, Star, UserCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  CURRENT_CYCLE,
  mockProfessors,
  mockReviews,
  mockSections,
  mockSubjects,
} from '../data/mockData';

type SemesterScope = 'ALL' | 'CURRENT' | 'PAST';

export function ProfessorsPage() {
  const [scope, setScope] = useState<SemesterScope>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Visual Review Form State (not persisted to backend yet)
  const [selectedProfessorId, setSelectedProfessorId] = useState(mockProfessors[0].id);
  const [selectedSubjectCode, setSelectedSubjectCode] = useState(
    mockProfessors[0].subjectsTaught[0]
  );
  const [rating, setRating] = useState(5);
  const [difficulty, setDifficulty] = useState(3);
  const [comment, setComment] = useState('');
  const [wouldTakeAgain, setWouldTakeAgain] = useState(true);
  const [reviewSubmittedNotice, setReviewSubmittedNotice] = useState<string | null>(null);

  const currentProfessorIds = new Set(
    mockSections
      .filter((section) => section.cycle === CURRENT_CYCLE)
      .map((section) => section.professorId)
  );
  const pastProfessorIds = new Set(
    mockSections
      .filter((section) => section.cycle !== CURRENT_CYCLE)
      .map((section) => section.professorId)
  );

  const filteredProfessors = mockProfessors.filter((professor) => {
    const matchesScope =
      scope === 'ALL' ||
      (scope === 'CURRENT' && currentProfessorIds.has(professor.id)) ||
      (scope === 'PAST' && pastProfessorIds.has(professor.id));

    const query = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !query ||
      professor.fullName.toLowerCase().includes(query) ||
      professor.department.toLowerCase().includes(query) ||
      professor.subjectsTaught.some((code) => code.toLowerCase().includes(query));

    return matchesScope && matchesQuery;
  });

  const selectedProfessor =
    mockProfessors.find((prof) => prof.id === selectedProfessorId) ?? mockProfessors[0];

  const handleProfessorChange = (newId: string) => {
    setSelectedProfessorId(newId);
    const prof = mockProfessors.find((p) => p.id === newId);
    if (prof && prof.subjectsTaught.length > 0) {
      setSelectedSubjectCode(prof.subjectsTaught[0]);
    }
  };

  const handleReviewSubmit = (event: FormEvent) => {
    event.preventDefault();
    setReviewSubmittedNotice(
      `Vista previa: tu reseña para ${selectedProfessor.fullName} (${rating}★) fue validada visualmente (sin guardar en base de datos aún).`
    );
    setComment('');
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
              Consulta docentes de este ciclo y anteriores, lee reseñas y redacta comentarios de
              ejemplo.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'ALL', label: 'Todos' },
                { key: 'CURRENT', label: `Semestre ${CURRENT_CYCLE}` },
                { key: 'PAST', label: 'Semestres pasados' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setScope(tab.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  scope === tab.key
                    ? 'bg-[#F59E0B] text-gray-950 shadow-xs'
                    : 'bg-amber-100/70 hover:bg-amber-200 text-amber-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Buscar profesor, departamento o clave de materia..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B] focus:bg-white"
          />
        </div>
      </div>

      {/* Main Content Grid: Professors List + Visual Review Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Professors Cards */}
        <div className="lg:col-span-8 space-y-4">
          {filteredProfessors.map((professor) => {
            const reviews = mockReviews.filter((r) => r.professorId === professor.id);
            const teachesCurrent = currentProfessorIds.has(professor.id);

            return (
              <article
                key={professor.id}
                className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-black text-gray-950">
                        {professor.fullName}
                      </h2>
                      {teachesCurrent && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                          Ciclo actual
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-gray-500 mt-0.5">
                      Depto. {professor.department}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200 self-start">
                    <Star className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B]" />
                    <span className="text-sm font-black text-gray-950">
                      {professor.averageRating.toFixed(1)}
                    </span>
                    <span className="text-xs text-gray-500">
                      ({professor.totalReviews} reseñas)
                    </span>
                  </div>
                </div>

                {/* Subjects Taught */}
                <div className="flex flex-wrap gap-1.5">
                  {professor.subjectsTaught.map((code) => {
                    const subject = mockSubjects.find((s) => s.code === code);
                    return (
                      <span
                        key={code}
                        className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-950"
                      >
                        {code} {subject ? `· ${subject.name}` : ''}
                      </span>
                    );
                  })}
                </div>

                {/* Sample Student Reviews */}
                <div className="space-y-2.5 pt-2 border-t border-amber-100">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                    Reseñas recientes de estudiantes
                  </p>
                  {reviews.length > 0 ? (
                    reviews.map((review) => (
                      <div
                        key={review.id}
                        className="bg-amber-50/60 rounded-xl p-3 border border-amber-100 text-xs space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-extrabold text-amber-900">
                            Materia {review.subjectCode} · {review.rating}/5 ★ (Dificultad:{' '}
                            {review.difficulty}/5)
                          </span>
                          <span className="text-[11px] text-gray-500">{review.createdAt}</span>
                        </div>
                        <p className="text-gray-700 leading-relaxed">{review.comment}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-gray-500 italic">
                      Sin reseñas destacadas mostradas aún.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Visual Review Submission Form */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-amber-200 p-5 shadow-sm lg:sticky lg:top-20">
          <div className="flex items-center gap-2 mb-3">
            <MessageSquarePlus className="w-5 h-5 text-[#F59E0B]" />
            <h2 className="text-base font-black text-gray-950">Escribir una reseña</h2>
          </div>
          <p className="text-xs text-gray-600 mb-4">
            Formulario visual de muestra para compartir tu experiencia con el docente (sin
            persistencia todavía).
          </p>

          {reviewSubmittedNotice && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{reviewSubmittedNotice}</span>
            </div>
          )}

          <form onSubmit={handleReviewSubmit} className="space-y-3.5 text-xs">
            <div>
              <label
                htmlFor="review-prof"
                className="block font-bold text-gray-700 mb-1"
              >
                Profesor
              </label>
              <select
                id="review-prof"
                value={selectedProfessorId}
                onChange={(event) => handleProfessorChange(event.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200 font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
              >
                {mockProfessors.map((prof) => (
                  <option key={prof.id} value={prof.id}>
                    {prof.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="review-subject"
                className="block font-bold text-gray-700 mb-1"
              >
                Materia cursada
              </label>
              <select
                id="review-subject"
                value={selectedSubjectCode}
                onChange={(event) => setSelectedSubjectCode(event.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200 font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
              >
                {selectedProfessor.subjectsTaught.map((code) => (
                  <option key={code} value={code}>
                    {code}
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
                      onClick={() => setRating(value)}
                      aria-label={`Calificar ${value} estrellas`}
                      className="cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          value <= rating
                            ? 'text-[#F59E0B] fill-[#F59E0B]'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-difficulty"
                  className="block font-bold text-gray-700 mb-1"
                >
                  Dificultad ({difficulty}/5)
                </label>
                <input
                  id="review-difficulty"
                  type="range"
                  min={1}
                  max={5}
                  value={difficulty}
                  onChange={(event) => setDifficulty(Number(event.target.value))}
                  className="w-full accent-[#F59E0B] mt-1.5"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="review-comment"
                className="block font-bold text-gray-700 mb-1"
              >
                Comentario
              </label>
              <textarea
                id="review-comment"
                rows={3}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="¿Cómo evalúa, explica o deja proyectos?"
                className="w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200 text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
              />
            </div>

            <label className="flex items-center gap-2 font-bold text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={wouldTakeAgain}
                onChange={(event) => setWouldTakeAgain(event.target.checked)}
                className="accent-[#F59E0B] w-4 h-4"
              />
              <span>¿Volverías a cursar con este profesor?</span>
            </label>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#F59E0B] hover:bg-amber-600 text-gray-950 font-extrabold text-sm shadow-sm transition cursor-pointer"
            >
              Publicar reseña (demo)
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
