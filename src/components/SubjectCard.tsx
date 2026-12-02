import { BookOpen, Clock, MapPin, User, Users } from 'lucide-react';
import { formatScheduleLabel } from '../data/mockData';
import type { Professor, Section, Subject } from '../types';

interface SubjectCardProps {
  subject: Subject;
  section: Section;
  professor: Professor;
  variant?: 'compact' | 'detailed';
  todayTimeLabel?: string;
  actionLabel?: string;
  actionDisabled?: boolean;
  onAction?: () => void;
  statusBadge?: string;
}

export function SubjectCard({
  subject,
  section,
  professor,
  variant = 'detailed',
  todayTimeLabel,
  actionLabel,
  actionDisabled = false,
  onAction,
  statusBadge,
}: SubjectCardProps) {
  if (variant === 'compact') {
    return (
      <article className="bg-[#FBBF24] hover:bg-[#F59E0B] transition-colors rounded-3xl px-5 py-4 shadow-md border border-amber-500/40 text-center flex flex-col justify-center min-h-[132px]">
        <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-tight text-gray-950 leading-snug line-clamp-2">
          {subject.name}
        </h3>
        <div className="mt-2 space-y-0.5 text-xs font-bold text-gray-900/90">
          <p>{todayTimeLabel ?? formatScheduleLabel(section.schedule)}</p>
          <p className="truncate">{professor.fullName}</p>
          <p className="text-amber-950 font-extrabold uppercase">{section.classroom}</p>
        </div>
      </article>
    );
  }

  const isFull = section.availableSeats <= 0;

  return (
    <article className="bg-white rounded-2xl border border-amber-200 shadow-sm hover:shadow-md transition p-4 sm:p-5 flex flex-col justify-between gap-4">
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

          {statusBadge ? (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
              {statusBadge}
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

      <div className="pt-3 border-t border-amber-100 flex items-center justify-between gap-3">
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

        {actionLabel && onAction && (
          <button
            type="button"
            disabled={actionDisabled || isFull}
            onClick={onAction}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              actionDisabled || isFull
                ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                : 'bg-[#F59E0B] hover:bg-amber-600 text-gray-950 shadow-sm active:scale-95'
            }`}
          >
            {isFull && !actionDisabled ? 'Sin cupo' : actionLabel}
          </button>
        )}
      </div>
    </article>
  );
}
