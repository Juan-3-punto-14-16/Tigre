import { ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ACTIVITY_EXTERNAL_LINKS } from '../data/mockData';

interface SidebarMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

type MenuGroup = 'subjects' | 'activities' | null;

function getInitialGroup(pathname: string): MenuGroup {
  if (pathname.startsWith('/subjects')) return 'subjects';
  if (pathname.startsWith('/workshops')) return 'activities';
  return null;
}

export function SidebarMenu({ isOpen, onClose }: SidebarMenuProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedGroup, setExpandedGroup] = useState<MenuGroup>(() =>
    getInitialGroup(location.pathname)
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleNavigate = (path: string) => {
    const nextGroup = getInitialGroup(path);
    if (nextGroup) {
      setExpandedGroup(nextGroup);
    }
    navigate(path);
    onClose();
  };

  const toggleGroup = (group: 'subjects' | 'activities') => {
    setExpandedGroup((prev) => (prev === group ? null : group));
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="fixed inset-0 z-50">
      {/* Semi-transparent backdrop */}
      <div
        className="fixed inset-0 bg-black/25 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Floating Rounded Orange Drawer matching wireframe */}
      <aside
        aria-label="Menú principal"
        className="fixed top-16 left-2 sm:left-4 w-64 max-h-[calc(100vh-5rem)] overflow-y-auto bg-[#F59E0B] border-2 border-amber-700/40 rounded-b-3xl rounded-tr-3xl shadow-2xl p-4 space-y-2.5 z-50"
      >
        {/* 1. Inicio */}
        <button
          type="button"
          onClick={() => handleNavigate('/')}
          className={`w-full px-4 py-2.5 rounded-full text-sm font-bold transition shadow-sm cursor-pointer flex items-center justify-center ${
            isActive('/')
              ? 'bg-amber-950 text-amber-100'
              : 'bg-gray-200 hover:bg-white text-gray-900'
          }`}
        >
          Inicio
        </button>

        {/* 2. Ver materias (Submenu) */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => toggleGroup('subjects')}
            aria-expanded={expandedGroup === 'subjects'}
            className={`w-full px-4 py-2.5 rounded-full text-sm font-bold transition shadow-sm cursor-pointer flex items-center justify-center gap-1.5 ${
              location.pathname.startsWith('/subjects')
                ? 'bg-gray-100 text-gray-950 ring-2 ring-amber-900/30'
                : 'bg-gray-200 hover:bg-white text-gray-900'
            }`}
          >
            <span>Ver materias</span>
            {expandedGroup === 'subjects' ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>

          {expandedGroup === 'subjects' && (
            <div className="space-y-2 px-1">
              <button
                type="button"
                onClick={() => handleNavigate('/subjects/scheduled')}
                className={`w-full px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition shadow-sm cursor-pointer text-center ${
                  isActive('/subjects/scheduled')
                    ? 'bg-amber-950 text-amber-100'
                    : 'bg-[#FDE68A] hover:bg-amber-100 text-gray-900'
                }`}
              >
                Materias agendadas
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('/subjects/curriculum')}
                className={`w-full px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition shadow-sm cursor-pointer text-center ${
                  isActive('/subjects/curriculum')
                    ? 'bg-amber-950 text-amber-100'
                    : 'bg-[#FDE68A] hover:bg-amber-100 text-gray-900'
                }`}
              >
                Malla curricular
              </button>
            </div>
          )}
        </div>

        {/* 3. Registro de materias */}
        <button
          type="button"
          onClick={() => handleNavigate('/registration')}
          className={`w-full px-4 py-2.5 rounded-full text-sm font-bold transition shadow-sm cursor-pointer flex items-center justify-center ${
            isActive('/registration')
              ? 'bg-amber-950 text-amber-100'
              : 'bg-gray-200 hover:bg-white text-gray-900'
          }`}
        >
          Registro de materias
        </button>

        {/* 4. Calificaciones */}
        <button
          type="button"
          onClick={() => handleNavigate('/grades')}
          className={`w-full px-4 py-2.5 rounded-full text-sm font-bold transition shadow-sm cursor-pointer flex items-center justify-center ${
            isActive('/grades')
              ? 'bg-amber-950 text-amber-100'
              : 'bg-gray-200 hover:bg-white text-gray-900'
          }`}
        >
          Calificaciones
        </button>

        {/* 5. Profesores */}
        <button
          type="button"
          onClick={() => handleNavigate('/professors')}
          className={`w-full px-4 py-2.5 rounded-full text-sm font-bold transition shadow-sm cursor-pointer flex items-center justify-center ${
            isActive('/professors')
              ? 'bg-amber-950 text-amber-100'
              : 'bg-gray-200 hover:bg-white text-gray-900'
          }`}
        >
          Profesores
        </button>

        {/* 6. Adeudos */}
        <button
          type="button"
          onClick={() => handleNavigate('/debts')}
          className={`w-full px-4 py-2.5 rounded-full text-sm font-bold transition shadow-sm cursor-pointer flex items-center justify-center ${
            isActive('/debts')
              ? 'bg-amber-950 text-amber-100'
              : 'bg-gray-200 hover:bg-white text-gray-900'
          }`}
        >
          Adeudos
        </button>

        {/* 7. Actividades (Submenu) */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => toggleGroup('activities')}
            aria-expanded={expandedGroup === 'activities'}
            className={`w-full px-4 py-2.5 rounded-full text-sm font-bold transition shadow-sm cursor-pointer flex items-center justify-center gap-1.5 ${
              isActive('/workshops')
                ? 'bg-gray-100 text-gray-950 ring-2 ring-amber-900/30'
                : 'bg-gray-200 hover:bg-white text-gray-900'
            }`}
          >
            <span>Actividades</span>
            {expandedGroup === 'activities' ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>

          {expandedGroup === 'activities' && (
            <div className="space-y-2 px-1">
              <a
                href={ACTIVITY_EXTERNAL_LINKS.socialService}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="w-full px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold bg-[#FDE68A] hover:bg-amber-100 text-gray-900 transition shadow-sm flex items-center justify-center gap-1.5"
              >
                <span>Servicio social</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 text-amber-900" />
              </a>
              <a
                href={ACTIVITY_EXTERNAL_LINKS.professionalPractices}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="w-full px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold bg-[#FDE68A] hover:bg-amber-100 text-gray-900 transition shadow-sm flex items-center justify-center gap-1.5"
              >
                <span>Prácticas profesionales</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 text-amber-900" />
              </a>
              <a
                href={ACTIVITY_EXTERNAL_LINKS.jobBoard}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="w-full px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold bg-[#FDE68A] hover:bg-amber-100 text-gray-900 transition shadow-sm flex items-center justify-center gap-1.5"
              >
                <span>Bolsa de trabajo</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 text-amber-900" />
              </a>
              <button
                type="button"
                onClick={() => handleNavigate('/workshops')}
                className={`w-full px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition shadow-sm cursor-pointer text-center ${
                  isActive('/workshops')
                    ? 'bg-amber-950 text-amber-100'
                    : 'bg-[#FDE68A] hover:bg-amber-100 text-gray-900'
                }`}
              >
                Talleres
              </button>
            </div>
          )}
        </div>

        {/* 8. Módulo de orientación */}
        <button
          type="button"
          onClick={() => handleNavigate('/orientation')}
          className={`w-full px-4 py-2.5 rounded-full text-sm font-bold transition shadow-sm cursor-pointer flex items-center justify-center text-center leading-tight ${
            isActive('/orientation')
              ? 'bg-amber-950 text-amber-100'
              : 'bg-gray-200 hover:bg-white text-gray-900'
          }`}
        >
          Módulo de orientación
        </button>
      </aside>
    </div>
  );
}
