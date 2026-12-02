import { AlertCircle, CheckCircle2, Receipt, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { HappyTigerIllustration } from '../components/HappyTigerIllustration';
import { mockDebts } from '../data/mockData';
import type { Debt } from '../types';

const CATEGORY_LABELS: Record<Debt['category'], string> = {
  tuition: 'Orden de pago',
  library: 'Biblioteca',
  laboratory: 'Laboratorio',
  administrative: 'Trámite administrativo',
};

export function DebtsPage() {
  const [viewMode, setViewMode] = useState<'pending' | 'debt-free'>('pending');

  const currentPendingDebts = mockDebts.filter((debt) => debt.status === 'pending');
  const accumulatedOverdueDebts = mockDebts.filter((debt) => debt.status === 'overdue');
  const paidDebts = mockDebts.filter((debt) => debt.status === 'paid');

  const totalPendingAmount = [...currentPendingDebts, ...accumulatedOverdueDebts].reduce(
    (sum, debt) => sum + debt.amount,
    0
  );

  return (
    <div className="space-y-6">
      {/* Header & Visual State Toggle */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#F59E0B]" />
            <h1 className="text-xl sm:text-2xl font-black text-gray-950">Adeudos</h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Consulta órdenes de pago pendientes del ciclo actual y adeudos acumulados de
            semestres anteriores.
          </p>
        </div>

        {/* Toggle between Pending View and Debt-Free Alternative View */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setViewMode('pending')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              viewMode === 'pending'
                ? 'bg-[#F59E0B] text-gray-950 shadow-sm'
                : 'bg-amber-100/70 hover:bg-amber-200 text-amber-950'
            }`}
          >
            Adeudos pendientes
          </button>
          <button
            type="button"
            onClick={() => setViewMode('debt-free')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              viewMode === 'debt-free'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Simular sin adeudos</span>
          </button>
        </div>
      </div>

      {viewMode === 'debt-free' ? (
        /* Alternative Empty State with Happy Tiger with Dollar-Bill Eyes */
        <section className="bg-white rounded-3xl border-2 border-amber-300 shadow-md p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-4">
          <HappyTigerIllustration />
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
              <CheckCircle2 className="w-4 h-4" />
              Cuenta al corriente
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-950">
              ¡Felicidades! No tienes adeudos pendientes
            </h2>
            <p className="text-sm text-gray-600 max-w-md mx-auto">
              Tu situación financiera en CUCEI se encuentra limpia. Puedes realizar trámites,
              reinscripción y consulta de constancias sin restricciones.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setViewMode('pending')}
            className="mt-2 px-5 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-amber-600 text-gray-950 text-xs font-extrabold transition cursor-pointer"
          >
            Ver ejemplo con adeudos pendientes
          </button>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Summary Banner */}
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-6 h-6 text-amber-700 shrink-0" />
              <div>
                <p className="text-xs font-extrabold uppercase text-amber-900">
                  Saldo total por liquidar (ejemplo)
                </p>
                <p className="text-2xl font-black text-gray-950">
                  ${totalPendingAmount.toLocaleString('es-MX')}.00 MXN
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-amber-900 bg-white px-3 py-1.5 rounded-xl border border-amber-200 self-start sm:self-center">
              {currentPendingDebts.length} del semestre · {accumulatedOverdueDebts.length}{' '}
              acumulados
            </span>
          </div>

          {/* Current Semester Pending Debts */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold text-gray-950">
              Cobros pendientes del semestre actual (2026-B)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentPendingDebts.map((debt) => (
                <article
                  key={debt.id}
                  className="bg-white rounded-2xl border border-amber-200 p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900">
                        {CATEGORY_LABELS[debt.category]}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        Pendiente
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-gray-950">
                      {debt.concept}
                    </h3>
                    <p className="text-xs text-gray-500">
                      Referencia: <span className="font-bold">{debt.referenceCode}</span> ·
                      Límite: {debt.dueDate}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-amber-100 flex items-center justify-between">
                    <span className="text-lg font-black text-gray-950">
                      ${debt.amount}.00 {debt.currency}
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewMode('debt-free')}
                      className="px-3.5 py-1.5 rounded-xl bg-[#F59E0B] hover:bg-amber-600 text-gray-950 text-xs font-extrabold transition cursor-pointer"
                    >
                      Descargar orden
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Accumulated Previous Semesters Debts */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold text-gray-950">
              Adeudos acumulados de semestres anteriores
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {accumulatedOverdueDebts.map((debt) => (
                <article
                  key={debt.id}
                  className="bg-white rounded-2xl border border-red-200 p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-gray-100 text-gray-800">
                        {CATEGORY_LABELS[debt.category]}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-red-100 text-red-700">
                        Vencido
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-gray-950">
                      {debt.concept}
                    </h3>
                    <p className="text-xs text-gray-500">
                      Referencia: <span className="font-bold">{debt.referenceCode}</span> ·
                      Venció: {debt.dueDate}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-red-100 flex items-center justify-between">
                    <span className="text-lg font-black text-red-700">
                      ${debt.amount}.00 {debt.currency}
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewMode('debt-free')}
                      className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold transition cursor-pointer"
                    >
                      Generar referencia
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Historical Paid Debts */}
          <section className="space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-600">
              Pagos recientes registrados
            </h2>
            <div className="bg-white rounded-2xl border border-amber-200 divide-y divide-amber-100">
              {paidDebts.map((debt) => (
                <div
                  key={debt.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm"
                >
                  <div>
                    <p className="font-bold text-gray-900">{debt.concept}</p>
                    <p className="text-xs text-gray-500">
                      Ref: {debt.referenceCode} · Fecha: {debt.dueDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-extrabold text-gray-900">
                      ${debt.amount}.00 {debt.currency}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800">
                      Pagado
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
