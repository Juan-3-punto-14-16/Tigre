import { AlertCircle, CheckCircle2, CreditCard, Loader2, Receipt } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { HappyTigerIllustration } from '../components/HappyTigerIllustration';
import { useAuth } from '../context/useAuth';
import { getStudentDebts, groupDebtsByStatus, payDebt } from '../services/debtsService';
import type { Debt } from '../types';

const CATEGORY_LABELS: Record<Debt['category'], string> = {
  tuition: 'Orden de pago',
  library: 'Biblioteca',
  laboratory: 'Laboratorio',
  administrative: 'Trámite administrativo',
};

type ActiveDebtVariant = 'pending' | 'overdue';

interface DebtVariantStyle {
  title: string;
  cardBorder: string;
  categoryBadge: string;
  statusLabel: string;
  statusBadge: string;
  datePrefix: string;
  dividerBorder: string;
  amountColor: string;
  buttonStyle: string;
}

const DEBT_VARIANT_STYLES: Record<ActiveDebtVariant, DebtVariantStyle> = {
  pending: {
    title: 'Cobros pendientes del semestre actual (2026-B)',
    cardBorder: 'border-amber-200',
    categoryBadge: 'bg-amber-100 text-amber-900',
    statusLabel: 'Pendiente',
    statusBadge: 'bg-amber-50 text-amber-800 border border-amber-200',
    datePrefix: 'Límite',
    dividerBorder: 'border-amber-100',
    amountColor: 'text-gray-950',
    buttonStyle: 'bg-[#F59E0B] hover:bg-amber-600 text-gray-950',
  },
  overdue: {
    title: 'Adeudos acumulados de semestres anteriores',
    cardBorder: 'border-red-200',
    categoryBadge: 'bg-gray-100 text-gray-800',
    statusLabel: 'Vencido',
    statusBadge: 'bg-red-100 text-red-700',
    datePrefix: 'Venció',
    dividerBorder: 'border-red-100',
    amountColor: 'text-red-700',
    buttonStyle: 'bg-red-600 hover:bg-red-700 text-white',
  },
};

function formatCurrencyAmount(amount: number): string {
  return amount.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function DebtSection({
  variant,
  debts,
  payingDebtId,
  onPay,
}: {
  variant: ActiveDebtVariant;
  debts: Debt[];
  payingDebtId: string | null;
  onPay: (debtId: string) => void;
}) {
  if (debts.length === 0) {
    return null;
  }

  const styles = DEBT_VARIANT_STYLES[variant];

  return (
    <section className="space-y-3">
      <h2 className="text-base sm:text-lg font-extrabold text-gray-950">{styles.title}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {debts.map((debt) => {
          const isPaying = payingDebtId === debt.id;

          return (
            <article
              key={debt.id}
              className={`bg-white rounded-2xl border ${styles.cardBorder} p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-3`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${styles.categoryBadge}`}>
                    {CATEGORY_LABELS[debt.category]}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${styles.statusBadge}`}>
                    {styles.statusLabel}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-extrabold text-gray-950">
                  {debt.concept}
                </h3>
                <p className="text-xs text-gray-500">
                  Referencia: <span className="font-bold">{debt.referenceCode ?? 'Sin referencia'}</span> ·{' '}
                  {styles.datePrefix}: {debt.dueDate}
                </p>
              </div>

              <div className={`pt-3 border-t ${styles.dividerBorder} flex items-center justify-between gap-2`}>
                <span className={`text-lg font-black ${styles.amountColor}`}>
                  ${formatCurrencyAmount(debt.amount)} {debt.currency}
                </span>
                <button
                  type="button"
                  disabled={payingDebtId !== null}
                  onClick={() => onPay(debt.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${styles.buttonStyle}`}
                >
                  {isPaying ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CreditCard className="w-3.5 h-3.5" />
                  )}
                  <span>{isPaying ? 'Registrando...' : 'Registrar pago'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function PaidDebtsHistory({ debts }: { debts: Debt[] }) {
  if (debts.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-600">
        Pagos recientes registrados
      </h2>
      <div className="bg-white rounded-2xl border border-amber-200 divide-y divide-amber-100">
        {debts.map((debt) => (
          <div
            key={debt.id}
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm"
          >
            <div>
              <p className="font-bold text-gray-900">{debt.concept}</p>
              <p className="text-xs text-gray-500">
                Ref: {debt.referenceCode ?? 'Sin referencia'} · Fecha: {debt.dueDate}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-extrabold text-gray-900">
                ${formatCurrencyAmount(debt.amount)} {debt.currency}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800">
                Pagado
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function DebtsPage() {
  const { student } = useAuth();
  const studentId = student?.id ?? null;
  const [debts, setDebts] = useState<Debt[]>([]);
  const [isLoading, setIsLoading] = useState(() => Boolean(studentId));
  const [payingDebtId, setPayingDebtId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!studentId) {
      return;
    }

    let cancelled = false;

    getStudentDebts(studentId)
      .then((result) => {
        if (!cancelled) {
          setDebts(result.all);
          setErrorMessage(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMessage('No se pudieron cargar tus adeudos desde la base de datos.');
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

  const handlePayDebt = async (debtId: string) => {
    setPayingDebtId(debtId);
    setErrorMessage(null);

    try {
      const updatedDebt = await payDebt(debtId);
      setDebts((currentDebts) =>
        currentDebts.map((item) => (item.id === updatedDebt.id ? updatedDebt : item)),
      );
    } catch {
      setErrorMessage('No se pudo registrar el pago del adeudo. Intenta nuevamente.');
    } finally {
      setPayingDebtId(null);
    }
  };

  const summary = useMemo(() => groupDebtsByStatus(debts), [debts]);
  const isDebtFree = !isLoading && !errorMessage && summary.totalPendingAmount === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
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

        {!isLoading && (
          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold self-start md:self-center ${
              summary.totalPendingAmount === 0
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : 'bg-amber-100 text-amber-900 border border-amber-200'
            }`}
          >
            {summary.totalPendingAmount === 0 ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Al corriente · $0.00 MXN</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4" />
                <span>{summary.active.length} adeudos activos</span>
              </>
            )}
          </span>
        )}
      </div>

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

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-amber-200 p-10 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-7 h-7 text-[#F59E0B] animate-spin" />
          <p className="text-sm font-bold text-gray-700">Consultando tus adeudos...</p>
        </div>
      ) : isDebtFree ? (
        <div className="space-y-6">
          {/* Debt-Free State with Happy Tiger Illustration */}
          <section className="bg-white rounded-3xl border-2 border-amber-300 shadow-md p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-4">
            <HappyTigerIllustration />
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                <CheckCircle2 className="w-4 h-4" />
                Cuenta al corriente · Saldo $0.00 MXN
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-gray-950">
                ¡Felicidades! No tienes adeudos pendientes
              </h2>
              <p className="text-sm text-gray-600 max-w-md mx-auto">
                Tu situación financiera en CUCEI está al corriente y te encuentras habilitado para
                inscribir materias, realizar trámites y consultar constancias sin restricciones.
              </p>
            </div>
          </section>

          <PaidDebtsHistory debts={summary.paid} />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary Banner */}
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-6 h-6 text-amber-700 shrink-0" />
              <div>
                <p className="text-xs font-extrabold uppercase text-amber-900">
                  Saldo total por liquidar
                </p>
                <p className="text-2xl font-black text-gray-950">
                  ${formatCurrencyAmount(summary.totalPendingAmount)} MXN
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-amber-900 bg-white px-3 py-1.5 rounded-xl border border-amber-200 self-start sm:self-center">
              {summary.pending.length} del semestre · {summary.overdue.length} acumulados
            </span>
          </div>

          <DebtSection
            variant="pending"
            debts={summary.pending}
            payingDebtId={payingDebtId}
            onPay={(debtId) => void handlePayDebt(debtId)}
          />

          <DebtSection
            variant="overdue"
            debts={summary.overdue}
            payingDebtId={payingDebtId}
            onPay={(debtId) => void handlePayDebt(debtId)}
          />

          <PaidDebtsHistory debts={summary.paid} />
        </div>
      )}
    </div>
  );
}
