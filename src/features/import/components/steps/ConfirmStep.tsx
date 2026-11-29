import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertTriangle, ArrowLeft, CheckCircle2, CreditCard, Landmark, Loader2, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { type Account, AccountType } from "@/features/dashboard/services/account.service";
import { getStatements, type Statement } from "@/features/dashboard/services/credit-card.service";
import type { Responsible } from "@/features/dashboard/services/responsible.service";
import { confirmImport } from "../../services/import.service";
import type { ImportConfirmPayload, ImportSession } from "../../types/import.types";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

interface ConfirmStepProps {
  session: ImportSession;
  accounts: Account[];
  responsibles: Responsible[];
  onBack: () => void;
}

function extractErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data?.error;
    if (typeof data === "string") return data;
    if (Array.isArray(data) && data[0]?.message) return String(data[0].message);
  }
  return "Erro ao importar transações. Tente novamente.";
}

function monthLabel(iso: string): string {
  return format(parseISO(iso), "MMMM 'de' yyyy", { locale: ptBR });
}

export function ConfirmStep({ session, accounts, responsibles, onBack }: ConfirmStepProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [statements, setStatements] = useState<Statement[]>([]);

  const selected = useMemo(() => session.transactions.filter((t) => t.included), [session.transactions]);
  const incomes = selected.filter((t) => t.type === "INCOME");
  const expenses = selected.filter((t) => t.type === "EXPENSE");
  const sum = (list: typeof selected) => list.reduce((acc, t) => acc + t.amount, 0);
  const possibleDuplicates = selected.filter((t) => t.isDuplicate).length;

  const account = accounts.find((a) => a.id === session.accountId);
  const isCard = account?.type.trim() === AccountType.CREDIT_CARD;
  const responsible = responsibles.find((r) => r.id === session.responsibleId);
  const responsibleLabel =
    responsible?.name ?? `${user?.name?.split(" ")[0] ?? "Titular"} (titular da conta)`;

  useEffect(() => {
    if (!isCard || !account) return;
    let cancelled = false;
    getStatements(account.id)
      .then((list) => {
        if (!cancelled) setStatements(list);
      })
      .catch(() => {
        if (!cancelled) setStatements([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isCard, account]);

  // Faturas pagas/fechadas que "engoliriam" lançamentos do arquivo
  const lockedHits = useMemo(() => {
    if (!isCard) return [];
    return statements
      .filter((s) => ["PAID", "CLOSED"].includes(s.status.trim()))
      .map((s) => {
        const start = parseISO(s.startDate).getTime();
        const end = parseISO(s.endDate).getTime();
        const count = selected.filter((t) => {
          const time = parseISO(t.date).getTime();
          return time >= start && time <= end;
        }).length;
        return { statement: s, count };
      })
      .filter((hit) => hit.count > 0);
  }, [isCard, statements, selected]);

  function buildPayload(): ImportConfirmPayload {
    return {
      userId: user!.id,
      accountId: session.accountId!,
      responsibleId: session.responsibleId,
      transactions: selected.map((t) => ({
        description: t.description.trim().slice(0, 200) || null,
        amount: t.amount,
        date: t.date,
        type: t.type,
        status: "CONFIRMED" as const,
        notes: t.notes,
        ...(t.responsibleId !== null ? { responsibleId: t.responsibleId } : {}),
      })),
    };
  }

  async function handleConfirm() {
    if (!user || session.accountId === null) return;
    setIsLoading(true);
    try {
      const result = await confirmImport(buildPayload());
      const where =
        result.statements.length > 0
          ? `Faturas: ${result.statements
              .map((s) => `${monthLabel(s.dueDate)} (${s.count})`)
              .join(", ")}`
          : undefined;
      toast.success(`${result.created} transações importadas com sucesso!`, { description: where });
      navigate("/history");
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  const AccountIcon = isCard ? CreditCard : Landmark;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl p-5 bg-zinc-900 text-white">
          <p className="text-[10px] font-black uppercase tracking-widest text-white/50">
            Total a importar
          </p>
          <p className="text-2xl font-black tracking-tight mt-1 tabular-nums">
            {selected.length} lançamentos
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-zinc-100">
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Receitas</p>
          <p className="text-xl font-black text-emerald-600 mt-1 tabular-nums">
            {currency.format(sum(incomes))}
          </p>
          <p className="text-[11px] font-medium text-zinc-400 mt-0.5">{incomes.length} lançamentos</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-zinc-100">
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Despesas</p>
          <p className="text-xl font-black text-rose-500 mt-1 tabular-nums">
            {currency.format(sum(expenses))}
          </p>
          <p className="text-[11px] font-medium text-zinc-400 mt-0.5">{expenses.length} lançamentos</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-zinc-100 p-6 space-y-4">
        <h2 className="text-sm font-black uppercase tracking-widest text-zinc-400">Destino</h2>
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-3 bg-zinc-50 rounded-2xl px-4 py-3">
            <div className="w-9 h-9 rounded-xl bg-white border border-zinc-100 flex items-center justify-center text-zinc-500">
              <AccountIcon size={16} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                {isCard ? "Cartão" : "Conta"}
              </p>
              <p className="text-sm font-bold text-zinc-900">{account?.name ?? "—"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-zinc-50 rounded-2xl px-4 py-3">
            <div className="w-9 h-9 rounded-xl bg-white border border-zinc-100 flex items-center justify-center text-zinc-500">
              <User size={16} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                Responsável padrão
              </p>
              <p className="text-sm font-bold text-zinc-900">{responsibleLabel}</p>
            </div>
          </div>
        </div>
        {isCard && (
          <p className="text-xs font-medium text-zinc-400">
            Cada lançamento será vinculado à fatura do ciclo da sua data de compra.
          </p>
        )}
      </div>

      {lockedHits.length > 0 && (
        <div className="flex gap-3 rounded-2xl border border-amber-100 bg-amber-50 px-5 py-4 text-amber-700">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div className="text-xs font-medium space-y-1">
            <p className="text-sm font-black">Há faturas já pagas ou fechadas neste período</p>
            {lockedHits.map(({ statement, count }) => (
              <p key={statement.id}>
                {count} lançamento{count !== 1 ? "s" : ""} pertence
                {count !== 1 ? "m" : ""} à fatura de{" "}
                <strong className="capitalize">{monthLabel(statement.dueDate)}</strong> (
                {statement.status.trim() === "PAID" ? "paga" : "fechada"}) e irão para a próxima fatura
                aberta.
              </p>
            ))}
            <p>
              Para lançar na fatura original, reabra ou exclua essa fatura em{" "}
              <Link to="/cards" className="font-black underline">
                Cartões
              </Link>{" "}
              antes de importar.
            </p>
          </div>
        </div>
      )}

      {possibleDuplicates > 0 && (
        <div className="flex gap-3 rounded-2xl border border-amber-100 bg-amber-50 px-5 py-4 text-xs font-medium text-amber-700">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p>
            Você manteve <strong>{possibleDuplicates}</strong> possível
            {possibleDuplicates !== 1 ? "is" : ""} duplicata{possibleDuplicates !== 1 ? "s" : ""} marcada
            {possibleDuplicates !== 1 ? "s" : ""} para importação.
          </p>
        </div>
      )}

      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={onBack}
          disabled={isLoading}
          className="rounded-xl h-12 px-6 font-bold border-zinc-200 text-zinc-600"
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
        </Button>
        <Button
          onClick={handleConfirm}
          disabled={isLoading || selected.length === 0}
          className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-12 px-6 shadow-lg shadow-emerald-600/20 font-bold transition-all active:scale-95"
        >
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="mr-2 h-4 w-4" />
          )}
          Confirmar importação
        </Button>
      </div>
    </div>
  );
}
