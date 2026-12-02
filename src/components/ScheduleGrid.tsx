import { DAY_LABELS_ES, type EnrichedEnrollment } from '../data/mockData';
import type { ScheduleSlot } from '../types';

interface ScheduleGridProps {
  items: EnrichedEnrollment[];
}

const WEEK_DAYS: ScheduleSlot['day'][] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const TIME_BLOCKS = [
  { label: '07:00 - 09:00', start: '07:00' },
  { label: '09:00 - 11:00', start: '09:00' },
  { label: '11:00 - 13:00', start: '11:00' },
  { label: '13:00 - 15:00', start: '13:00' },
  { label: '15:00 - 17:00', start: '15:00' },
  { label: '17:00 - 19:00', start: '17:00' },
];

export function ScheduleGrid({ items }: ScheduleGridProps) {
  return (
    <div className="space-y-4">
      {/* Desktop Timetable */}
      <div className="hidden lg:block bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#F59E0B] text-gray-950 text-xs font-extrabold uppercase tracking-wider">
                <th className="py-3 px-3 border-r border-amber-600/25 w-32 text-center">
                  Horario
                </th>
                {WEEK_DAYS.map((day) => (
                  <th
                    key={day}
                    className="py-3 px-3 border-r last:border-r-0 border-amber-600/25 text-center"
                  >
                    {DAY_LABELS_ES[day]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {TIME_BLOCKS.map((block) => (
                <tr key={block.start} className="align-top">
                  <td className="py-4 px-2 text-xs font-bold text-amber-900 bg-amber-50/70 border-r border-amber-100 text-center whitespace-nowrap">
                    {block.label}
                  </td>
                  {WEEK_DAYS.map((day) => {
                    const matched = items.filter((item) =>
                      item.section.schedule.some(
                        (slot) => slot.day === day && slot.startTime === block.start
                      )
                    );

                    return (
                      <td
                        key={`${block.start}-${day}`}
                        className="p-2 border-r last:border-r-0 border-amber-100 min-w-[140px] h-24 bg-white"
                      >
                        {matched.map((item) => (
                          <div
                            key={`${item.section.id}-${day}-${block.start}`}
                            className="bg-amber-100 border border-amber-300 rounded-xl p-2 text-[11px] leading-snug shadow-xs"
                          >
                            <p className="font-extrabold text-amber-950 line-clamp-2">
                              {item.subject.name}
                            </p>
                            <p className="font-bold text-amber-800 mt-1">
                              {item.subject.code} · {item.section.sectionCode}
                            </p>
                            <p className="text-gray-700 font-semibold mt-0.5">
                              {item.section.classroom}
                            </p>
                          </div>
                        ))}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile / Tablet Day-Grouped Schedule */}
      <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-3">
        {WEEK_DAYS.map((day) => {
          const dayItems = items
            .flatMap((item) =>
              item.section.schedule
                .filter((slot) => slot.day === day)
                .map((slot) => ({ item, slot }))
            )
            .sort((a, b) => a.slot.startTime.localeCompare(b.slot.startTime));

          if (dayItems.length === 0) {
            return null;
          }

          return (
            <div
              key={day}
              className="bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden"
            >
              <div className="bg-[#F59E0B] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-gray-950">
                {DAY_LABELS_ES[day]}
              </div>
              <div className="p-3 space-y-2.5">
                {dayItems.map(({ item, slot }) => (
                  <div
                    key={`${item.section.id}-${slot.day}-${slot.startTime}`}
                    className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-amber-900">
                        {slot.startTime} - {slot.endTime}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-950 font-bold text-[11px]">
                        {item.section.classroom}
                      </span>
                    </div>
                    <p className="font-extrabold text-gray-950 mt-1">{item.subject.name}</p>
                    <p className="text-gray-600 font-medium mt-0.5">
                      {item.subject.code} · Sección {item.section.sectionCode} ·{' '}
                      {item.professor.fullName}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
