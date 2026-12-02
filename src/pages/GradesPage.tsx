import { Award, BookCheck, Clock3, GraduationCap } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/useAuth';
import { CURRENT_CYCLE, getStudentGrades } from '../data/mockData';

const GRADE_CYCLE_OPTIONS = [
  { value: 'ALL', label: 'Todos los ciclos' },
  { value: CURRENT_CYCLE, label: `${CURRENT_CYCLE} (Actual)` },
  { value: '2026-A', label: '2026-A' },
  { value: '2025-B', label: '2025-B' },
  { value: '2025-A', label: '2025-A' },
];

const GRADE_TYPE_LABELS = {
  ordinary: 'Ordinario',
  extraordinary: 'Extraordinario',
  accredited: 'Acreditado',
} as const;

export function GradesPage() {
  const { student } = useAuth();
  const [selectedCycle, setSelectedCycle] = useState('ALL');

  const allGrades = getStudentGrades('ALL');
  const filteredGrades = getStudentGrades(selectedCycle);

  const completedGrades = allGrades.filter((item) => item.grade.score !== null);
  const computedGpa =
    completedGrades.length > 0
      ? (
          completedGrades.reduce((sum, item) => sum + (item.grade.score ?? 0), 0) /
          completedGrades.length
        ).toFixed(2)
      : (student?.gpa ?? 0).toFixed(2);

  const inProgressCount = allGrades.filter((item) => item.grade.score === null).length;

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
            value={selectedCycle}
            onChange={(event) => setSelectedCycle(event.target.value)}
            className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-xs sm:text-sm font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
          >
            {GRADE_CYCLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#F59E0B]/20 flex items-center justify-center text-amber-800 shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase">Promedio general</p>
            <p className="text-2xl font-black text-gray-950">{computedGpa}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <BookCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase">Créditos acumulados</p>
            <p className="text-2xl font-black text-gray-950">
              {student?.creditsEarned ?? 256}
              <span className="text-sm font-bold text-gray-500">
                /{student?.totalCredits ?? 344}
              </span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
            <Clock3 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase">Materias en curso</p>
            <p className="text-2xl font-black text-gray-950">{inProgressCount}</p>
          </div>
        </div>
      </div>

      {/* Desktop Grades Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F59E0B] text-gray-950 text-xs font-extrabold uppercase tracking-wider">
              <th className="py-3.5 px-4">Clave</th>
              <th className="py-3.5 px-4">Materia</th>
              <th className="py-3.5 px-4">Ciclo</th>
              <th className="py-3.5 px-4 text-center">Créditos</th>
              <th className="py-3.5 px-4">Tipo</th>
              <th className="py-3.5 px-4 text-center">Calificación</th>
              <th className="py-3.5 px-4 text-center">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-100 text-sm">
            {filteredGrades.map(({ grade, section, subject, professor }) => {
              const isInProgress = grade.score === null || grade.passed === null;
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
                  <td className="py-3.5 px-4 font-semibold text-gray-700">
                    {section.cycle}
                  </td>
                  <td className="py-3.5 px-4 text-center font-bold text-gray-800">
                    {subject.credits}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-gray-600">
                    {GRADE_TYPE_LABELS[grade.gradeType]}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {isInProgress ? (
                      <span className="text-xs font-bold text-amber-700">—</span>
                    ) : (
                      <span className="text-base font-black text-gray-950">
                        {grade.score}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {isInProgress ? (
                      <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                        En curso
                      </span>
                    ) : grade.passed ? (
                      <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800">
                        Aprobada
                      </span>
                    ) : (
                      <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-extrabold bg-red-100 text-red-700">
                        No aprobada
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Grades Cards */}
      <div className="md:hidden space-y-3">
        {filteredGrades.map(({ grade, section, subject, professor }) => {
          const isInProgress = grade.score === null || grade.passed === null;
          return (
            <article
              key={grade.id}
              className="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900">
                  {subject.code} · {section.cycle}
                </span>
                {isInProgress ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                    En curso
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800">
                    Calificación: {grade.score}
                  </span>
                )}
              </div>
              <h3 className="text-sm font-extrabold text-gray-950">{subject.name}</h3>
              <p className="text-xs text-gray-600">
                {professor.fullName} · {subject.credits} créditos ·{' '}
                {GRADE_TYPE_LABELS[grade.gradeType]}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
