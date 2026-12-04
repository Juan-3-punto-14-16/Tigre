import { Check, Cloud, Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [studentCode, setStudentCode] = useState('2275337');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const result = await login(studentCode, password);
      if (result.success) {
        navigate('/');
      } else {
        setErrorMessage(result.error ?? 'Código o contraseña incorrectos');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-dotted-canvas flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-sm bg-[#FEF3C7] rounded-3xl shadow-xl border border-amber-200/90 px-7 py-9 sm:px-9 sm:py-10">
        {/* Stylized Brand Title "Tigre 🐯" */}
        <div className="text-center mb-8 select-none">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight inline-flex items-center gap-2">
            <span>
              <span className="text-[#F59E0B]">T</span>
              <span className="text-gray-700">i</span>
              <span className="text-[#F59E0B]">g</span>
              <span className="text-gray-700">r</span>
              <span className="text-[#F59E0B]">e</span>
            </span>
            <span role="img" aria-label="Tigre">
              🐯
            </span>
          </h1>
          <p className="text-xs font-semibold text-amber-800/80 mt-1">
            Sistema Escolar Universitario · CUCEI
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Student Code Field */}
          <div>
            <label
              htmlFor="student-code"
              className="block text-xs font-extrabold uppercase tracking-wider text-[#F59E0B] mb-1.5"
            >
              CÓDIGO
            </label>
            <input
              id="student-code"
              type="text"
              value={studentCode}
              onChange={(event) => setStudentCode(event.target.value)}
              placeholder="2275337"
              className="w-full px-4 py-3 rounded-lg bg-gray-200/90 text-gray-800 font-semibold text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] focus:bg-white transition"
            />
          </div>

          {/* Password Field */}
          <div>
            <label
              htmlFor="student-password"
              className="block text-xs font-extrabold uppercase tracking-wider text-[#F59E0B] mb-1.5"
            >
              CONTRASEÑA
            </label>
            <div className="relative">
              <input
                id="student-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="******"
                className="w-full px-4 py-3 pr-11 rounded-lg bg-gray-200/90 text-gray-800 font-semibold text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] focus:bg-white transition"
              />
              <button
                type="button"
                aria-label="Mantener presionado para ver la contraseña"
                aria-pressed={showPassword}
                title="Mantén presionado para ver la contraseña"
                onPointerDown={(event) => {
                  event.preventDefault();
                  setShowPassword(true);
                }}
                onPointerUp={() => setShowPassword(false)}
                onPointerLeave={() => setShowPassword(false)}
                onPointerCancel={() => setShowPassword(false)}
                onKeyDown={(event) => {
                  if (event.key === ' ' || event.key === 'Enter') {
                    event.preventDefault();
                    setShowPassword(true);
                  }
                }}
                onKeyUp={(event) => {
                  if (event.key === ' ' || event.key === 'Enter') {
                    setShowPassword(false);
                  }
                }}
                onBlur={() => setShowPassword(false)}
                className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-500 hover:text-gray-800 active:text-[#F59E0B] transition cursor-pointer select-none"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Visual Cloudflare Verification Widget */}
          <div className="pt-2 pb-1 flex justify-center">
            <div className="w-full bg-[#22252A] border border-gray-600 rounded-md px-3 py-2.5 flex items-center justify-between shadow-inner">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4 text-white stroke-[3]" />
                </span>
                <span className="text-xs font-semibold text-gray-100">
                  ¡Operación exitosa!
                </span>
              </div>

              <div className="text-right leading-tight">
                <div className="flex items-center justify-end gap-1">
                  <Cloud className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B]" />
                </div>
                <p className="text-[8px] font-extrabold tracking-widest text-gray-200 uppercase">
                  CLOUDFLARE
                </p>
                <p className="text-[7px] text-gray-400 underline">
                  Privacidad · Ayuda
                </p>
              </div>
            </div>
          </div>

          {errorMessage && (
            <p role="alert" className="text-xs font-semibold text-red-700 text-center">
              {errorMessage}
            </p>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3 rounded-xl bg-[#F59E0B] hover:bg-amber-600 active:scale-[0.99] text-gray-950 font-extrabold text-sm sm:text-base shadow-md transition cursor-pointer"
          >
            {isSubmitting ? 'Iniciando sesión...' : 'Iniciar Sesión'}
          </button>
        </form>
      </div>
    </div>
  );
}
