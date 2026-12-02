import { TEAM_FOOTER_INFO } from '../data/mockData';

export function Footer() {
  return (
    <footer className="w-full bg-[#F59E0B] border-t border-amber-600/30 text-gray-950 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs sm:text-sm">
          {/* Course & Teacher Metadata */}
          <div className="space-y-0.5 text-center md:text-left">
            <p className="font-extrabold tracking-tight">
              Tigre 🐯 · {TEAM_FOOTER_INFO.course}
            </p>
            <p className="font-semibold text-gray-900/90">
              Profesor: <span className="font-bold">{TEAM_FOOTER_INFO.professor}</span> ·
              Calendario: <span className="font-bold">{TEAM_FOOTER_INFO.cycle}</span>
            </p>
          </div>

          {/* 4 Team Members */}
          <div className="text-center md:text-right">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-950/80 mb-1">
              Integrantes del equipo
            </p>
            <div className="flex flex-wrap justify-center md:justify-end gap-x-3 gap-y-1 font-semibold text-xs text-gray-950">
              {TEAM_FOOTER_INFO.members.map((member) => (
                <span
                  key={member}
                  className="bg-amber-200/60 px-2.5 py-0.5 rounded-full border border-amber-700/15"
                >
                  {member}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
