import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import type { Responsible } from "@/features/dashboard/services/responsible.service";
import { CuratorshipTable, type TransactionPatch } from "../CuratorshipTable";
import type { ImportSession, ImportTransactionType } from "../../types/import.types";

const ITEMS_PER_PAGE = 100;
const BULK_PLACEHOLDER = "__bulk__";
const BULK_DEFAULT_RESPONSIBLE = "default";

type Filter = "all" | "new" | "duplicates";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "new", label: "Novos" },
  { value: "duplicates", label: "Duplicatas" },
];

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

interface CuratorshipStepProps {
  session: ImportSession;
  responsibles: Responsible[];
  onSessionChange: (session: ImportSession) => void;
  onBack: () => void;
  onNext: () => void;
}

export function CuratorshipStep({
  session,
  responsibles,
  onSessionChange,
  onBack,
  onNext,
}: CuratorshipStepProps) {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const defaultResponsibleName =
    responsibles.find((r) => r.id === session.responsibleId)?.name ??
    user?.name?.split(" ")[0] ??
    "titular";

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return session.transactions.filter((t) => {
      if (filter === "new" && t.isDuplicate) return false;
      if (filter === "duplicates" && !t.isDuplicate) return false;
      return !term || t.description.toLowerCase().includes(term);
    });
  }, [session.transactions, search, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  const included = session.transactions.filter((t) => t.included);
  const incomeTotal = included.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0);
  const expenseTotal = included
    .filter((t) => t.type === "EXPENSE")
    .reduce((s, t) => s + t.amount, 0);
  const duplicateCount = session.transactions.filter((t) => t.isDuplicate).length;
  const filteredIncluded = filtered.filter((t) => t.included);
  const pageIncludedCount = pageItems.filter((t) => t.included).length;

  function updateMany(ids: Set<string>, patch: TransactionPatch) {
    onSessionChange({
      ...session,
      transactions: session.transactions.map((t) => (ids.has(t.id) ? { ...t, ...patch } : t)),
    });
  }

  const bulkIds = () => new Set(filteredIncluded.map((t) => t.id));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl p-5 bg-zinc-900 text-white">
          <p className="text-[10px] font-black uppercase tracking-widest text-white/50">
            Para importar
          </p>
          <p className="text-2xl font-black tracking-tight mt-1 tabular-nums">
            {included.length}
            <span className="text-sm text-white/50 font-bold"> / {session.transactions.length}</span>
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-zinc-100">
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Receitas</p>
          <p className="text-xl font-black text-emerald-600 mt-1 tabular-nums">
            {currency.format(incomeTotal)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-zinc-100">
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Despesas</p>
          <p className="text-xl font-black text-rose-500 mt-1 tabular-nums">
            {currency.format(expenseTotal)}
          </p>
        </div>
        <div className="bg-amber-50 rounded-2xl p-5 border border-amber-100">
          <p className="text-[10px] font-black uppercase tracking-widest text-amber-500">
            Possíveis duplicatas
          </p>
          <p className="text-xl font-black text-amber-700 mt-1">{duplicateCount}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex gap-1 bg-white border border-zinc-100 rounded-2xl p-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => {
                setFilter(f.value);
                setPage(1);
              }}
              className={`px-4 py-1.5 rounded-xl text-[11px] font-black transition-all ${
                filter === f.value ? "bg-zinc-900 text-white shadow-sm" : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            placeholder="Buscar descrição"
            aria-label="Buscar por descrição"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="h-9 pl-8 pr-3 w-48 text-[11px] font-bold text-zinc-600 bg-white border border-zinc-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 lg:ml-auto flex-wrap">
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
            Em lote ({filteredIncluded.length})
          </span>
          <Select
            value={BULK_PLACEHOLDER}
            onValueChange={(value) =>
              updateMany(bulkIds(), {
                responsibleId: value === BULK_DEFAULT_RESPONSIBLE ? null : Number(value),
              })
            }
          >
            <SelectTrigger
              aria-label="Responsável em lote"
              className="h-9 w-44 rounded-2xl bg-white border-zinc-100 text-[11px] font-bold text-zinc-600"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-white rounded-xl shadow-lg border-zinc-100 max-h-60">
              <SelectItem value={BULK_PLACEHOLDER} disabled>
                Responsável…
              </SelectItem>
              <SelectItem value={BULK_DEFAULT_RESPONSIBLE}>Padrão da importação</SelectItem>
              {responsibles.map((r) => (
                <SelectItem key={r.id} value={r.id.toString()}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={BULK_PLACEHOLDER}
            onValueChange={(value) =>
              updateMany(bulkIds(), { type: value as ImportTransactionType })
            }
          >
            <SelectTrigger
              aria-label="Tipo em lote"
              className="h-9 w-32 rounded-2xl bg-white border-zinc-100 text-[11px] font-bold text-zinc-600"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-white rounded-xl shadow-lg border-zinc-100">
              <SelectItem value={BULK_PLACEHOLDER} disabled>
                Tipo…
              </SelectItem>
              <SelectItem value="EXPENSE">Despesa</SelectItem>
              <SelectItem value="INCOME">Receita</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <CuratorshipTable
        transactions={pageItems}
        responsibles={responsibles}
        defaultResponsibleName={defaultResponsibleName}
        allIncluded={pageItems.length > 0 && pageIncludedCount === pageItems.length}
        someIncluded={pageIncludedCount > 0 && pageIncludedCount < pageItems.length}
        onUpdate={(id, patch) => updateMany(new Set([id]), patch)}
        onToggleAll={(value) => updateMany(new Set(pageItems.map((t) => t.id)), { included: value })}
      />

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
            Página {currentPage} de {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Página anterior"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
              className="w-10 h-10 rounded-xl bg-white border border-zinc-100 flex items-center justify-center text-zinc-500 hover:bg-zinc-50 disabled:opacity-40 transition-all shadow-sm"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              aria-label="Próxima página"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(currentPage + 1)}
              className="w-10 h-10 rounded-xl bg-white border border-zinc-100 flex items-center justify-center text-zinc-500 hover:bg-zinc-50 disabled:opacity-40 transition-all shadow-sm"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={onBack}
          className="rounded-xl h-12 px-6 font-bold border-zinc-200 text-zinc-600"
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
        </Button>
        <Button
          onClick={onNext}
          disabled={included.length === 0}
          className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-12 px-6 shadow-lg shadow-emerald-600/20 font-bold transition-all active:scale-95"
        >
          Continuar <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
