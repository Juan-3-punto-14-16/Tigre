import { AlertTriangle, Calendar, History, Loader2, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ScheduleGrid } from '../components/ScheduleGrid';
import { SubjectCard } from '../components/SubjectCard';
import { useAuth } from '../context/useAuth';
import { supabase } from '../services/supabaseClient';
import {
  CURRENT_CYCLE,
  PROFESSOR_COLUMNS,
  type ProfessorDbRow,
  compareCyclesDesc,
  firstRelation,
  toProfessor,
} from '../services/supabaseHelpers';
import type {
  Enrollment,
  EnrollmentStatus,
  Professor,
  ScheduleSlot,
  Section,
  Subject,
} from '../types';

interface SubjectJoinRow {
  id: string;
  code: string;
  name: string;
  credits: number;
  department: string;
  semester_suggested: number | null;
}

interface SectionJoinRow {
  id: string;
  nrc: string;
  section_code: string;
  subject_id: string;
  professor_id: string;
  cycle: string;
  schedule: unknown;
  classroom: string;
  available_seats: number;
  total_seats: number;
  subjects: SubjectJoinRow | SubjectJoinRow[] | null;
  professors: ProfessorDbRow | ProfessorDbRow[] | null;
}

interface EnrollmentQueryRow {
  id: string;
  student_id: string;
  section_id: string;
  status: EnrollmentStatus;
  enrolled_at: string;
  sections: SectionJoinRow | SectionJoinRow[] | null;
}

interface ScheduledEnrollmentItem {
  enrollment: Enrollment;
  section: Section;
  subject: Subject;
  professor: Professor;
}

const ENROLLMENT_SELECT = [
  'id, student_id, section_id, status, enrolled_at,',
  'sections(id, nrc, section_code, subject_id, professor_id, cycle, schedule, classroom, available_seats, total_seats,',
  'subjects(id, code, name, credits, department, semester_suggested),',
  `professors(${PROFESSOR_COLUMNS}))`,
].join(' ');

const VALID_DAYS = new Set<ScheduleSlot['day']>([
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]);

function parseScheduleSlots(raw: unknown): ScheduleSlot[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw.filter((entry): entry is ScheduleSlot => {
    if (typeof entry !== 'object' || entry === null) {
      return false;
    }
    const slot = entry as Partial<ScheduleSlot>;
    return (
      typeof slot.day === 'string' &&
      VALID_DAYS.has(slot.day) &&
      typeof slot.startTime === 'string' &&
      typeof slot.endTime === 'string'
    );
  });
}

function mapEnrollmentRow(row: EnrollmentQueryRow): ScheduledEnrollmentItem | null {
  if (row.status === 'dropped') {
    return null;
  }

  const sectionRow = firstRelation(row.sections);
  const subjectRow = sectionRow ? firstRelation(sectionRow.subjects) : null;
  if (!sectionRow || !subjectRow) {
    return null;
  }

  const professorRow = firstRelation(sectionRow.professors);

  return {
    enrollment: {
      id: row.id,
      studentId: row.student_id,
      sectionId: row.section_id,
      status: row.status,
      enrolledAt: row.enrolled_at,
    },
    section: {
      id: sectionRow.id,
      nrc: sectionRow.nrc,
      sectionCode: sectionRow.section_code,
      subjectId: sectionRow.subject_id,
      professorId: sectionRow.professor_id,
      cycle: sectionRow.cycle,
      schedule: parseScheduleSlots(sectionRow.schedule),
      classroom: sectionRow.classroom,
      availableSeats: sectionRow.available_seats,
      totalSeats: sectionRow.total_seats,
    },
    subject: {
      id: subjectRow.id,
      code: subjectRow.code,
      name: subjectRow.name,
      credits: subjectRow.credits,
      department: subjectRow.department,
      semesterSuggested: subjectRow.semester_suggested ?? undefined,
    },
    professor: professorRow
      ? toProfessor(professorRow)
      : {
          id: sectionRow.professor_id,
          fullName: 'Profesor por asignar',
          department: subjectRow.department,
          averageRating: 0,
          totalReviews: 0,
          subjectsTaught: [],
        },
  };
}

export function ScheduledSubjectsPage() {
  const { student } = useAuth();
  const studentId = student?.id;
  const [selectedCycle, setSelectedCycle] = useState(CURRENT_CYCLE);
  const [showPastSelector, setShowPastSelector] = useState(false);
  const [allEnrollments, setAllEnrollments] = useState<ScheduledEnrollmentItem[]>([]);
  const [isLoading, setIsLoading] = useState(() => Boolean(studentId));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!studentId) {
      return;
    }

    let cancelled = false;

    async function loadEnrollments() {
      if (!supabase) {
        if (!cancelled) {
          setErrorMessage('Supabase no está configurado. Verifica las variables en .env.local.');
          setIsLoading(false);
        }
        return;
      }

      try {
        const { data, error } = await supabase
          .from('enrollments')
          .select(ENROLLMENT_SELECT)
          .eq('student_id', studentId)
          .neq('status', 'dropped')
          .order('enrolled_at', { ascending: true })
          .returns<EnrollmentQueryRow[]>();

        if (cancelled) return;

        if (error) {
          console.error('[ScheduledSubjectsPage] Error fetching enrollments:', error);
          setErrorMessage('No se pudieron cargar tus materias agendadas desde la base de datos.');
          setAllEnrollments([]);
          return;
        }

        const mapped = (data ?? [])
          .map(mapEnrollmentRow)
          .filter((item): item is ScheduledEnrollmentItem => item !== null);

        setAllEnrollments(mapped);
        setErrorMessage(null);
      } catch (error: unknown) {
        if (cancelled) return;
        console.error('[ScheduledSubjectsPage] Unexpected error fetching enrollments:', error);
        setErrorMessage('No se pudieron cargar tus materias agendadas desde la base de datos.');
        setAllEnrollments([]);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadEnrollments();

    return () => {
      cancelled = true;
    };
  }, [studentId, reloadToken]);

  const availableCycles = useMemo(() => {
    const cycleSet = new Set<string>([CURRENT_CYCLE]);
    for (const item of allEnrollments) {
      if (item.section.cycle) {
        cycleSet.add(item.section.cycle);
      }
    }

    return Array.from(cycleSet)
      .sort(compareCyclesDesc)
      .map((cycle) => ({
        value: cycle,
        label:
          cycle === CURRENT_CYCLE
            ? `Semestre actual (${cycle})`
            : `Semestre pasado (${cycle})`,
        isPast: cycle !== CURRENT_CYCLE,
      }));
  }, [allEnrollments]);

  const enrollments = useMemo(
    () =>
      allEnrollments
        .filter((item) => item.section.cycle === selectedCycle)
        .sort((a, b) => a.subject.code.localeCompare(b.subject.code, 'es')),
    [allEnrollments, selectedCycle],
  );

  const isCurrentCycle = selectedCycle === CURRENT_CYCLE;

  const totalCredits = useMemo(
    () => enrollments.reduce((sum, item) => sum + item.subject.credits, 0),
    [enrollments],
  );

  const handleRetry = () => {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadToken((prev) => prev + 1);
  };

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
            {enrollments.length} {enrollments.length === 1 ? 'materia' : 'materias'} ·{' '}
            {totalCredits} créditos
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
              Volver a ciclo actual ({CURRENT_CYCLE})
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
            {availableCycles.map((cycle) => (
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

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-amber-200 p-10 shadow-sm flex flex-col items-center justify-center gap-3 text-gray-600">
          <Loader2 className="w-6 h-6 animate-spin text-[#F59E0B]" />
          <p className="text-sm font-semibold">Cargando tus materias agendadas...</p>
        </div>
      ) : errorMessage ? (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-3"
        >
          <div className="inline-flex items-center gap-2 text-sm font-bold text-red-800">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <div>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold bg-red-600 hover:bg-red-700 text-white transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reintentar</span>
            </button>
          </div>
        </div>
      ) : (
        <>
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
            {enrollments.length > 0 ? (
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
            ) : (
              <div className="bg-white/90 rounded-2xl border border-amber-200 p-6 text-center text-sm font-semibold text-gray-600">
                No tienes materias inscritas en el ciclo {selectedCycle}.
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
