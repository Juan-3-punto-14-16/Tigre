import { CheckCircle2, Filter, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SubjectCard } from '../components/SubjectCard';
import { CURRENT_CYCLE, getEnrichedSections, getStudentEnrollments } from '../data/mockData';

export function RegistrationPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const initialEnrolledIds = useMemo(
    () => getStudentEnrollments(CURRENT_CYCLE).map((item) => item.section.id),
    []
  );
  const [demoSelectedIds, setDemoSelectedIds] = useState<string[]>(initialEnrolledIds);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const offeredSections = getEnrichedSections(CURRENT_CYCLE);
  const departments = Array.from(
    new Set(offeredSections.map((item) => item.subject.department))
  );

  const filteredSections = offeredSections.filter(({ section, subject, professor }) => {
    const query = searchQuery.trim().toLowerCase();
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

  const handleDemoSchedule = (sectionId: string, subjectName: string) => {
    const isAlreadySelected = demoSelectedIds.includes(sectionId);
    if (isAlreadySelected) {
      setDemoSelectedIds((prev) => prev.filter((id) => id !== sectionId));
      setFeedbackMessage(`Vista previa: se removió "${subjectName}" de tu selección temporal.`);
    } else {
      setDemoSelectedIds((prev) => [...prev, sectionId]);
      setFeedbackMessage(
        `Vista previa: "${subjectName}" marcada para agendar (sin guardar en base de datos aún).`
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-gray-950">
              Registro de materias — Oferta {CURRENT_CYCLE}
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              Explora las secciones abiertas por clave, NRC o profesor. Modo visual de ejemplo sin
              persistencia.
            </p>
          </div>
          <span className="self-start sm:self-center px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold border border-amber-300">
            {filteredSections.length} secciones visibles
          </span>
        </div>

        {/* Search & Filters */}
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
      </div>

      {/* Feedback Banner */}
      {feedbackMessage && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      {/* Offered Sections List */}
      {filteredSections.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSections.map(({ section, subject, professor }) => {
            const isSelected = demoSelectedIds.includes(section.id);
            return (
              <SubjectCard
                key={section.id}
                subject={subject}
                section={section}
                professor={professor}
                statusBadge={isSelected ? 'Preseleccionada' : undefined}
                actionLabel={isSelected ? 'Quitar (demo)' : 'Agendar'}
                onAction={() => handleDemoSchedule(section.id, subject.name)}
              />
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center text-sm font-semibold text-gray-600">
          No se encontraron secciones que coincidan con tu búsqueda.
        </div>
      )}
    </div>
  );
}
