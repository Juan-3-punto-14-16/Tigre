import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  Compass,
  Dumbbell,
  GraduationCap,
  Layers,
  Loader2,
  Receipt,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HomeMemeCard } from '../components/HomeMemeCard';
import { SubjectCard } from '../components/SubjectCard';
import { useAuth } from '../context/useAuth';
import {
  CURRENT_CYCLE,
  DAY_LABELS_ES,
  getClassesForDay,
  getHomeDashboardData,
  getLocalTodayInfo,
  type CalendarDay,
  type HomeDashboardData,
} from '../services/homeService';
import type { ScheduleSlot } from '../types';

const WEEKDAY_BUTTONS: readonly ScheduleSlot['day'][] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

interface QuickAccessItem {
  to: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

const QUICK_ACCESS_LINKS: readonly QuickAccessItem[] = [
  {
    to: '/subjects/scheduled',
    label: 'Materias agendadas',
    description: 'Consulta tu horario completo',
    icon: CalendarCheck,
  },
  {
    to: '/subjects/curriculum',
    label: 'Malla curricular',
    description: 'Avance de créditos y plan',
    icon: Layers,
  },
  {
    to: '/registration',
    label: 'Registro de materias',
    description: 'Inscribe o ajusta tu carga',
    icon: BookOpen,
  },
  {
    to: '/grades',
    label: 'Calificaciones',
    description: 'Historial y promedios',
    icon: Award,
  },
  {
    to: '/professors',
    label: 'Profesores',
    description: 'Reseñas y evaluaciones',
    icon: Users,
  },
  {
    to: '/debts',
    label: 'Adeudos',
    description: 'Órdenes de pago y saldo',
    icon: Receipt,
  },
  {
    to: '/workshops',
    label: 'Talleres',
    description: 'Actividades y créditos extra',
    icon: Dumbbell,
  },
  {
    to: '/orientation',
    label: 'Orientación',
    description: 'Mapa y edificios CUCEI',
    icon: Compass,
  },
];

const EMPTY_DASHBOARD: HomeDashboardData = {
  cycle: CURRENT_CYCLE,
  enrollments: [],
  enrolledSubjectsCount: 0,
  enrolledCredits: 0,
  overallAverage: null,
  gradedCount: 0,
  hasDebts: false,
  activeDebtsCount: 0,
  pendingDebtAmount: 0,
};

function formatStudentGreetingName(fullName?: string): string {
  const words = (fullName ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (words.length === 0) {
    return 'Estudiante';
  }
  return words
    .join(' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatMoney(amount: number): string {
  return amount.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function HomePage() {
  const { student } = useAuth();
  const studentId = student?.id ?? null;

  const todayInfo = useMemo(() => getLocalTodayInfo(), []);
  const [selectedDay, setSelectedDay] = useState<CalendarDay>(() => todayInfo.day);
  const [dashboard, setDashboard] = useState<HomeDashboardData>(EMPTY_DASHBOARD);
  const [isLoading, setIsLoading] = useState(() => Boolean(studentId));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!studentId) {
      return;
    }

    let cancelled = false;

    getHomeDashboardData(studentId, CURRENT_CYCLE)
      .then((data) => {
        if (!cancelled) {
          setDashboard(data);
          setErrorMessage(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMessage('No se pudo cargar tu resumen académico desde Supabase.');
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
    setErrorMessage(null);
    setReloadToken((count) => count + 1);
  };

  const dayClasses = useMemo(
    () => getClassesForDay(dashboard.enrollments, selectedDay),
    [dashboard.enrollments, selectedDay],
  );

  const isViewingToday = selectedDay === todayInfo.day;
  const activeDateSubtitle = isViewingToday
    ? `Hoy · ${todayInfo.dateLabel}`
    : DAY_LABELS_ES[selectedDay];
  const formattedFirstName = formatStudentGreetingName(student?.fullName);

  const summaryCards = [
    {
      label: 'Materias inscritas',
      value: String(dashboard.enrolledSubjectsCount),
      detail: `Ciclo ${dashboard.cycle}`,
      to: '/subjects/scheduled',
      icon: BookOpen,
      toneClass: 'border-amber-200 bg-white text-gray-950',
      badgeClass: 'bg-amber-100 text-amber-800',
    },
    {
      label: 'Créditos en curso',
      value: String(dashboard.enrolledCredits),
      detail: `Ciclo ${dashboard.cycle}`,
      to: '/subjects/curriculum',
      icon: GraduationCap,
      toneClass: 'border-amber-200 bg-white text-gray-950',
      badgeClass: 'bg-amber-100 text-amber-800',
    },
    {
      label: 'Promedio general',
      value: dashboard.overallAverage !== null ? dashboard.overallAverage.toFixed(1) : '—',
      detail:
        dashboard.gradedCount > 0
          ? `${dashboard.gradedCount} materias evaluadas`
          : 'Sin calificaciones registradas',
      to: '/grades',
      icon: Award,
      toneClass: 'border-amber-200 bg-white text-gray-950',
      badgeClass: 'bg-amber-100 text-amber-800',
    },
    {
      label: 'Estado de adeudos',
      value: dashboard.hasDebts ? `$${formatMoney(dashboard.pendingDebtAmount)}` : 'Al corriente',
      detail: dashboard.hasDebts
        ? `${dashboard.activeDebtsCount} adeudo(s) activo(s)`
        : 'Sin adeudos pendientes',
      to: '/debts',
      icon: Receipt,
      toneClass: dashboard.hasDebts
        ? 'border-red-200 bg-red-50/60 text-red-900'
        : 'border-emerald-200 bg-emerald-50/60 text-emerald-900',
      badgeClass: dashboard.hasDebts
        ? 'bg-red-100 text-red-700'
        : 'bg-emerald-100 text-emerald-700',
    },
  ];

  const emptyDayMessage =
    selectedDay === 'Sunday'
      ? 'Hoy es domingo, día de descanso. No tienes clases programadas.'
      : dashboard.enrollments.length === 0
        ? `Aún no tienes materias inscritas en el ciclo ${dashboard.cycle}.`
        : `No tienes clases programadas para ${DAY_LABELS_ES[selectedDay].toLowerCase()}.`;

  return (
    <div className="space-y-8">
      {errorMessage && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-xs sm:text-sm font-semibold text-red-800">{errorMessage}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold transition cursor-pointer self-start sm:self-center"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Executive Summary KPIs */}
      <section aria-label="Resumen académico" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, index) => (
              <div
                key={`kpi-skeleton-${index}`}
                className="h-28 rounded-2xl border border-amber-200 bg-white/80 p-4 animate-pulse flex flex-col justify-between"
              >
                <div className="h-3 w-24 rounded bg-amber-200/70" />
                <div className="h-7 w-16 rounded bg-amber-200/80" />
                <div className="h-3 w-28 rounded bg-amber-100" />
              </div>
            ))
          : summaryCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className={`rounded-2xl border p-4 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-2 ${card.toneClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-gray-600">{card.label}</span>
                    <span className={`p-1.5 rounded-lg ${card.badgeClass}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                  </div>
                  <p className="text-xl sm:text-2xl font-black leading-tight">{card.value}</p>
                  <p className="text-[11px] font-semibold text-gray-500">{card.detail}</p>
                </Link>
              );
            })}
      </section>

      {/* Today's Schedule Header */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <span className="h-[2px] w-6 sm:w-10 bg-gray-900 rounded-full" />
              <h1 className="text-3xl sm:text-4xl font-black text-[#F59E0B] tracking-tight">
                Horario
              </h1>
              <span className="h-[2px] flex-1 bg-gray-900 rounded-full" />
            </div>
            <p className="text-sm sm:text-base font-extrabold text-[#F59E0B] mt-1 pl-9 sm:pl-13">
              Clases de hoy · {activeDateSubtitle}
            </p>
          </div>

          {/* Day switcher */}
          <div className="flex flex-wrap items-center gap-1.5">
            <CalendarDays className="w-4 h-4 text-amber-700 mr-1 hidden sm:inline" />
            {todayInfo.day === 'Sunday' && (
              <button
                type="button"
                onClick={() => setSelectedDay('Sunday')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  selectedDay === 'Sunday'
                    ? 'bg-[#F59E0B] text-gray-950 shadow-xs'
                    : 'bg-amber-100/80 hover:bg-amber-200 text-amber-900'
                }`}
              >
                Dom
              </button>
            )}
            {WEEKDAY_BUTTONS.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  selectedDay === day
                    ? 'bg-[#F59E0B] text-gray-950 shadow-xs'
                    : 'bg-amber-100/80 hover:bg-amber-200 text-amber-900'
                }`}
              >
                {DAY_LABELS_ES[day].slice(0, 3)}
              </button>
            ))}
            {!isViewingToday && (
              <button
                type="button"
                onClick={() => setSelectedDay(todayInfo.day)}
                className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-gray-900 text-amber-300 hover:bg-gray-800 transition cursor-pointer"
              >
                Hoy
              </button>
            )}
          </div>
        </div>

        {/* Today's Classes Cards */}
        {isLoading ? (
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2 text-xs font-bold text-amber-900">
              <Loader2 className="w-4 h-4 animate-spin text-[#F59E0B]" />
              <span>Consultando tus clases en Supabase...</span>
            </div>
            <div className="flex flex-wrap justify-center gap-4 sm:gap-5">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={`class-skeleton-${index}`}
                  className="w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)] max-w-xs h-[132px] rounded-3xl bg-amber-200/70 border border-amber-300/60 animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : dayClasses.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-4 sm:gap-5">
            {dayClasses.map(({ item, slot }) => (
              <div
                key={`${item.section.id}-${slot.day}-${slot.startTime}`}
                className="w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)] max-w-xs"
              >
                <SubjectCard
                  variant="compact"
                  subject={item.subject}
                  section={item.section}
                  professor={item.professor}
                  todayTimeLabel={`${slot.startTime} - ${slot.endTime}`}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white/90 rounded-2xl border border-amber-200 p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-gray-700">{emptyDayMessage}</p>
            {dashboard.enrollments.length === 0 && (
              <Link
                to="/registration"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-amber-600 text-gray-950 text-xs font-extrabold transition"
              >
                <span>Ir a Registro de materias</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        )}
      </section>

      {/* Quick Access Links */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-600">
          Accesos rápidos
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {QUICK_ACCESS_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="group bg-white rounded-2xl border border-amber-200 hover:border-amber-400 p-3.5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="p-2 rounded-xl bg-amber-100 text-amber-900">
                    <Icon className="w-4 h-4" />
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#F59E0B] transition" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-gray-950">{item.label}</p>
                  <p className="text-[11px] text-gray-500 mt-0.5">{item.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <hr className="border-amber-300/80" />

      {/* Greeting & Friendly University Meme Section */}
      <section className="space-y-4">
        <div className="max-w-xl mx-auto text-center sm:text-left">
          <h2 className="text-xl sm:text-2xl font-black text-[#F59E0B] leading-tight">
            ¡Buenos días {formattedFirstName}!
          </h2>
          <p className="text-lg sm:text-xl font-extrabold text-[#F59E0B]">El día de hoy:</p>
        </div>

        <HomeMemeCard />
      </section>
    </div>
  );
}
