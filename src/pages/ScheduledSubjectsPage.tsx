import { Calendar, History } from 'lucide-react';
import { useState } from 'react';
import { ScheduleGrid } from '../components/ScheduleGrid';
import { SubjectCard } from '../components/SubjectCard';
import { CURRENT_CYCLE, getStudentEnrollments } from '../data/mockData';

const AVAILABLE_CYCLES = [
  { value: CURRENT_CYCLE, label: 'Semestre actual (2026-B)', isPast: false },
  { value: '2026-A', label: 'Semestre pasado (2026-A)', isPast: true },
  { value: '2025-B', label: 'Semestre pasado (2025-B)', isPast: true },
];

export function ScheduledSubjectsPage() {
  const [selectedCycle, setSelectedCycle] = useState(CURRENT_CYCLE);
  const [showPastSelector, setShowPastSelector] = useState(false);

  const enrollments = getStudentEnrollments(selectedCycle);
  const isCurrentCycle = selectedCycle === CURRENT_CYCLE;

  const totalCredits = enrollments.reduce(
    (sum, item) => sum + item.subject.credits,
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white rounded-2xl border border-amber-200 p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#F59E0B]" />
            <h1 className="text-xl sm:text-2xl font-black text-gray-950">
              Materias agendadas
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Ciclo <span className="font-extrabold text-amber-800">{selectedCycle}</span> ·{' '}
            {enrollments.length} materias · {totalCredits} créditos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isCurrentCycle && (
            <button
              type="button"
              onClick={() => {
                setSelectedCycle(CURRENT_CYCLE);
                setShowPastSelector(false);
              }}
              className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#F59E0B] hover:bg-amber-600 text-gray-950 transition cursor-pointer"
            >
              Volver a ciclo actual (2026-B)
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPastSelector((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 transition cursor-pointer"
          >
            <History className="w-4 h-4 text-amber-800" />
            <span>Consultar semestres pasados</span>
          </button>
        </div>
      </div>

      {/* Past Semesters Selector Panel */}
      {showPastSelector && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-bold text-amber-950">
            Selecciona el calendario escolar que deseas visualizar:
          </p>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_CYCLES.map((cycle) => (
              <button
                key={cycle.value}
                type="button"
                onClick={() => setSelectedCycle(cycle.value)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedCycle === cycle.value
                    ? 'bg-[#F59E0B] text-gray-950 shadow-sm'
                    : 'bg-white hover:bg-amber-100 text-gray-800 border border-amber-200'
                }`}
              >
                {cycle.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Weekly Schedule Grid */}
      <section className="space-y-3">
        <h2 className="text-base sm:text-lg font-extrabold text-gray-950">
          Horario semanal ({selectedCycle})
        </h2>
        <ScheduleGrid items={enrollments} />
      </section>

      {/* Detailed Enrolled Sections */}
      <section className="space-y-3">
        <h2 className="text-base sm:text-lg font-extrabold text-gray-950">
          Detalle de secciones inscritas
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {enrollments.map((item) => (
            <SubjectCard
              key={item.enrollment.id}
              subject={item.subject}
              section={item.section}
              professor={item.professor}
              statusBadge={isCurrentCycle ? 'Inscrita' : 'Cursada'}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
