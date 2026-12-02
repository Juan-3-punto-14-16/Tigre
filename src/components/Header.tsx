import { Bell, LogOut, Menu, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { MOCK_NOTIFICATIONS } from '../data/mockData';

interface HeaderProps {
  isMenuOpen: boolean;
  onToggleMenu: () => void;
}

export function Header({ isMenuOpen, onToggleMenu }: HeaderProps) {
  const { student, logout } = useAuth();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const rightActionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        rightActionsRef.current &&
        !rightActionsRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setShowProfileMenu(false);
    logout();
    navigate('/login');
  };

  const unreadCount = MOCK_NOTIFICATIONS.filter((item) => item.unread).length;

  return (
    <header className="sticky top-0 z-40 w-full bg-[#F59E0B] shadow-md border-b border-amber-600/30">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Hamburger + Student Identity */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={onToggleMenu}
            aria-label={isMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-expanded={isMenuOpen}
            className="p-2 -ml-1 rounded-xl text-white hover:bg-amber-600/40 active:scale-95 transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/80"
          >
            <Menu className="w-7 h-7 stroke-[2.5]" />
          </button>

          <div
            onClick={() => navigate('/')}
            className="min-w-0 cursor-pointer select-none"
            title="Ir a Inicio"
          >
            <p className="text-xs sm:text-sm font-extrabold tracking-tight text-gray-950 uppercase truncate">
              {student?.fullName ?? 'SAUL EDUARDO QUEVEDO PEREZ'}
            </p>
            <p className="text-[11px] sm:text-xs font-bold text-gray-900/85 uppercase truncate">
              {student?.career ?? 'INFORMATICA'} {student?.semester ?? 7}MO SEMESTRE
            </p>
          </div>
        </div>

        {/* Right: Notifications & Tiger Profile */}
        <div ref={rightActionsRef} className="relative flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowNotifications((prev) => !prev);
                setShowProfileMenu(false);
              }}
              aria-label="Ver notificaciones"
              className="relative p-2 rounded-full text-white hover:bg-amber-600/40 transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/80"
            >
              <Bell className="w-6 h-6 fill-white text-white" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-red-600 ring-2 ring-[#F59E0B]" />
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-xl border border-amber-200 overflow-hidden z-50">
                <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-900">Avisos escolares</span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                    {unreadCount} nuevos
                  </span>
                </div>
                <ul className="divide-y divide-amber-100 max-h-72 overflow-y-auto">
                  {MOCK_NOTIFICATIONS.map((notif) => (
                    <li
                      key={notif.id}
                      className={`px-4 py-3 text-left transition ${
                        notif.unread ? 'bg-amber-50/40' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-gray-900">{notif.title}</p>
                        <span className="text-[11px] text-gray-500 shrink-0">{notif.timeAgo}</span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1 leading-relaxed">{notif.message}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Tiger Profile Avatar */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowProfileMenu((prev) => !prev);
                setShowNotifications(false);
              }}
              aria-label="Perfil del estudiante"
              className="w-10 h-10 rounded-full bg-amber-100 border-2 border-white shadow-sm flex items-center justify-center text-xl hover:scale-105 active:scale-95 transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-white"
            >
              <span role="img" aria-label="Tigre">
                🐯
              </span>
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-amber-200 overflow-hidden z-50">
                <div className="p-4 bg-amber-50 border-b border-amber-200">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full bg-amber-200 flex items-center justify-center text-xl shrink-0">
                      🐯
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-gray-900 truncate">
                        {student?.fullName}
                      </p>
                      <p className="text-[11px] font-semibold text-amber-800">
                        Código: {student?.studentCode} · {student?.campus}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                    <div className="bg-white rounded-lg p-1.5 border border-amber-200">
                      <p className="text-[10px] text-gray-500 uppercase font-semibold">Promedio</p>
                      <p className="text-sm font-extrabold text-amber-700">{student?.gpa}</p>
                    </div>
                    <div className="bg-white rounded-lg p-1.5 border border-amber-200">
                      <p className="text-[10px] text-gray-500 uppercase font-semibold">Créditos</p>
                      <p className="text-sm font-extrabold text-amber-700">
                        {student?.creditsEarned}/{student?.totalCredits}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      navigate('/');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-amber-50 rounded-xl transition cursor-pointer"
                  >
                    <User className="w-4 h-4 text-amber-600" />
                    Mi horario de hoy
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Cerrar sesión
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
