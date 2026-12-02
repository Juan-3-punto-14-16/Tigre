import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { HomeMemeCard } from '../components/HomeMemeCard';
import { SubjectCard } from '../components/SubjectCard';
import { useAuth } from '../context/useAuth';
import { CURRENT_CYCLE, DAY_LABELS_ES, getStudentEnrollments } from '../data/mockData';
import type { ScheduleSlot } from '../types';

const DAY_OPTIONS: { day: ScheduleSlot['day']; dateLabel: string }[] = [
  { day: 'Monday', dateLabel: 'Lunes 30/Nov' },
  { day: 'Tuesday', dateLabel: 'Martes 01/Dic' },
  { day: 'Wednesday', dateLabel: 'Miércoles 02/Dic' },
  { day: 'Thursday', dateLabel: 'Jueves 03/Dic' },
  { day: 'Friday', dateLabel: 'Viernes 04/Dic' },
];

export function HomePage() {
  const { student } = useAuth();
  const [selectedDay, setSelectedDay] = useState<ScheduleSlot['day']>('Monday');

  const currentEnrollments = getStudentEnrollments(CURRENT_CYCLE);
  const selectedDayInfo =
    DAY_OPTIONS.find((item) => item.day === selectedDay) ?? DAY_OPTIONS[0];

  const dayClasses = currentEnrollments
    .flatMap((item) =>
      item.section.schedule
        .filter((slot) => slot.day === selectedDay)
        .map((slot) => ({ item, slot }))
    )
    .sort((a, b) => a.slot.startTime.localeCompare(b.slot.startTime));

  const firstName = student?.fullName.split(' ').slice(0, 2).join(' ') ?? 'Saul Eduardo';
  const formattedFirstName = firstName
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());

  return (
    <div className="space-y-8">
      {/* Schedule Header matching Wireframe */}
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
              {selectedDayInfo.dateLabel}
            </p>
          </div>

          {/* Optional day switcher for interactive preview */}
          <div className="flex flex-wrap items-center gap-1.5">
            <CalendarDays className="w-4 h-4 text-amber-700 mr-1 hidden sm:inline" />
            {DAY_OPTIONS.map((option) => (
              <button
                key={option.day}
                type="button"
                onClick={() => setSelectedDay(option.day)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  selectedDay === option.day
                    ? 'bg-[#F59E0B] text-gray-950 shadow-xs'
                    : 'bg-amber-100/80 hover:bg-amber-200 text-amber-900'
                }`}
              >
                {DAY_LABELS_ES[option.day].slice(0, 3)}
              </button>
            ))}
          </div>
        </div>

        {/* Today's Classes Cards (5 rounded orange cards on Monday like wireframe) */}
        {dayClasses.length > 0 ? (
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
          <div className="bg-white/80 rounded-2xl border border-amber-200 p-6 text-center text-sm font-semibold text-gray-700">
            No tienes clases programadas para este día.
          </div>
        )}
      </section>

      <hr className="border-amber-300/80" />

      {/* Greeting & Friendly University Meme Section */}
      <section className="space-y-4">
        <div className="max-w-xl mx-auto text-center sm:text-left">
          <h2 className="text-xl sm:text-2xl font-black text-[#F59E0B] leading-tight">
            ¡Buenos días {formattedFirstName}!
          </h2>
          <p className="text-lg sm:text-xl font-extrabold text-[#F59E0B]">
            El día de hoy:
          </p>
        </div>

        <HomeMemeCard />
      </section>
    </div>
  );
}
