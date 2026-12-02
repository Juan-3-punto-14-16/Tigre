import { Award, CheckCircle2, Clock, Dumbbell, MapPin, User, Users } from 'lucide-react';
import { useState } from 'react';
import { mockWorkshops } from '../data/mockData';
import type { Workshop } from '../types';

const CATEGORY_LABELS: Record<Workshop['category'], string> = {
  technology: 'Tecnología',
  academic: 'Académico',
  sports: 'Deportes',
  culture: 'Cultura',
};

export function WorkshopsPage() {
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | Workshop['category']>('ALL');
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const filteredWorkshops = mockWorkshops.filter(
    (workshop) => selectedCategory === 'ALL' || workshop.category === selectedCategory
  );

  const handleToggleWorkshop = (workshop: Workshop) => {
    const alreadyIn = registeredIds.includes(workshop.id);
    if (alreadyIn) {
      setRegisteredIds((prev) => prev.filter((id) => id !== workshop.id));
      setToastMessage(`Vista previa: saliste del taller "${workshop.title}".`);
    } else {
      setRegisteredIds((prev) => [...prev, workshop.id]);
      setToastMessage(
        `Vista previa: inscripción de ejemplo registrada en "${workshop.title}".`
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Category Filters */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-[#F59E0B]" />
            <h1 className="text-xl sm:text-2xl font-black text-gray-950">
              Actividades — Talleres CUCEI
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Explora talleres extracurriculares, clubes tecnológicos y actividades deportivas con
            créditos complementarios.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              selectedCategory === 'ALL'
                ? 'bg-[#F59E0B] text-gray-950 shadow-xs'
                : 'bg-amber-100/70 hover:bg-amber-200 text-amber-950'
            }`}
          >
            Todos
          </button>
          {(Object.keys(CATEGORY_LABELS) as Workshop['category'][]).map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                selectedCategory === category
                  ? 'bg-[#F59E0B] text-gray-950 shadow-xs'
                  : 'bg-amber-100/70 hover:bg-amber-200 text-amber-950'
              }`}
            >
              {CATEGORY_LABELS[category]}
            </button>
          ))}
        </div>
      </div>

      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Workshops Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredWorkshops.map((workshop) => {
          const isRegistered = registeredIds.includes(workshop.id);
          return (
            <article
              key={workshop.id}
              className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900">
                    {CATEGORY_LABELS[workshop.category]}
                  </span>
                  {workshop.creditsValue && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      <Award className="w-3.5 h-3.5" />
                      +{workshop.creditsValue} créd.
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="text-base font-black text-gray-950 leading-snug">
                    {workshop.title}
                  </h2>
                  <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">
                    {workshop.description}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs text-gray-700 pt-1">
                  <p className="flex items-center gap-2 font-semibold">
                    <User className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{workshop.instructor}</span>
                  </p>
                  <p className="flex items-center gap-2 font-semibold">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{workshop.schedule}</span>
                  </p>
                  <p className="flex items-center gap-2 font-semibold">
                    <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{workshop.location}</span>
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-amber-100 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-gray-600">
                  <Users className="w-4 h-4 text-amber-600" />
                  {workshop.availableSeats}/{workshop.totalSeats} cupos
                </span>

                <button
                  type="button"
                  onClick={() => handleToggleWorkshop(workshop)}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    isRegistered
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-[#F59E0B] hover:bg-amber-600 text-gray-950 shadow-xs'
                  }`}
                >
                  {isRegistered ? 'Preinscrito (demo)' : 'Inscribirse'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
