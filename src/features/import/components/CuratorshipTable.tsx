import { AlertCircle, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Responsible } from "@/features/dashboard/services/responsible.service";
import type { ImportTransactionType, ParsedTransaction } from "../types/import.types";

const DEFAULT_RESPONSIBLE = "default";

export type TransactionPatch = Partial<
  Pick<
    ParsedTransaction,
    "date" | "description" | "amount" | "type" | "responsibleId" | "included"
  >
>;

interface CuratorshipTableProps {
  transactions: ParsedTransaction[];
  responsibles: Responsible[];
  defaultResponsibleName: string;
  allIncluded: boolean;
  someIncluded: boolean;
  onUpdate: (id: string, patch: TransactionPatch) => void;
  onToggleAll: (included: boolean) => void;
}

const inputClass =
  "h-9 rounded-xl bg-zinc-50 border-zinc-200 text-[13px] font-medium focus-visible:ring-emerald-500";

const TYPE_OPTIONS: { value: ImportTransactionType; label: string; active: string }[] = [
  { value: "EXPENSE", label: "Despesa", active: "bg-rose-500 text-white shadow-sm" },
  { value: "INCOME", label: "Receita", active: "bg-emerald-600 text-white shadow-sm" },
];

export function CuratorshipTable({
  transactions,
  responsibles,
  defaultResponsibleName,
  allIncluded,
  someIncluded,
  onUpdate,
  onToggleAll,
}: CuratorshipTableProps) {
  return (
    <div className="bg-white rounded-3xl border border-zinc-100 overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-3 border-b border-zinc-50 bg-zinc-50/50">
        <Checkbox
          aria-label="Marcar todos os lançamentos desta página"
          checked={allIncluded ? true : someIncluded ? "indeterminate" : false}
          onCheckedChange={(checked) => onToggleAll(checked === true)}
          className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
        />
        <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
          Marcar todos desta página
        </span>
      </div>

      {transactions.length === 0 ? (
        <div className="py-14 text-center">
          <p className="text-sm font-bold text-zinc-900">Nenhum lançamento encontrado</p>
          <p className="text-xs text-zinc-400 mt-1">Ajuste a busca ou os filtros.</p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-50/80">
          {transactions.map((t) => {
            const isExpense = t.type === "EXPENSE";
            return (
              <div
                key={t.id}
                className={`flex flex-wrap lg:flex-nowrap items-center gap-3 px-6 py-3.5 transition-colors hover:bg-zinc-50/80 ${
                  t.included ? "" : "opacity-50"
                }`}
              >
                <Checkbox
                  aria-label={`Importar ${t.description}`}
                  checked={t.included}
                  onCheckedChange={(checked) => onUpdate(t.id, { included: checked === true })}
                  className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                />

                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    isExpense ? "bg-rose-50 text-rose-500" : "bg-emerald-50 text-emerald-600"
                  }`}
                >
                  {isExpense ? <ArrowDownRight size={18} /> : <ArrowUpRight size={18} />}
                </div>

                <div className="flex-1 min-w-[180px] space-y-1">
                  <Input
                    aria-label="Descrição"
                    maxLength={200}
                    value={t.description}
                    onChange={(e) => onUpdate(t.id, { description: e.target.value })}
                    className={`${inputClass} font-bold text-zinc-900`}
                  />
                  {t.isDuplicate && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-600">
                      <AlertCircle size={10} /> Possível duplicata
                    </span>
                  )}
                </div>

                <Input
                  type="date"
                  aria-label="Data"
                  value={t.date.slice(0, 10)}
                  onChange={(e) => {
                    if (e.target.value) {
                      onUpdate(t.id, { date: `${e.target.value}T12:00:00.000Z` });
                    }
                  }}
                  className={`${inputClass} w-36`}
                />

                <div className="flex gap-1 bg-zinc-50 border border-zinc-100 rounded-xl p-1">
                  {TYPE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={t.type === option.value}
                      onClick={() => onUpdate(t.id, { type: option.value })}
                      className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                        t.type === option.value
                          ? option.active
                          : "text-zinc-400 hover:text-zinc-700"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  aria-label="Valor"
                  defaultValue={t.amount}
                  key={`${t.id}-${t.amount}`}
                  onBlur={(e) => {
                    const value = Number(e.target.value);
                    if (Number.isFinite(value) && value > 0) {
                      if (value !== t.amount) onUpdate(t.id, { amount: value });
                    } else {
                      e.target.value = String(t.amount);
                    }
                  }}
                  className={`${inputClass} w-28 text-right font-black tabular-nums ${
                    isExpense ? "text-zinc-900" : "text-emerald-600"
                  }`}
                />

                <Select
                  value={t.responsibleId?.toString() ?? DEFAULT_RESPONSIBLE}
                  onValueChange={(value) =>
                    onUpdate(t.id, {
                      responsibleId: value === DEFAULT_RESPONSIBLE ? null : Number(value),
                    })
                  }
                >
                  <SelectTrigger
                    aria-label="Responsável"
                    className="h-9 w-40 rounded-xl bg-zinc-50 border-zinc-200 text-[13px] font-medium"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white rounded-xl shadow-lg border-zinc-100 max-h-60">
                    <SelectItem value={DEFAULT_RESPONSIBLE}>
                      Padrão ({defaultResponsibleName})
                    </SelectItem>
                    {responsibles.map((r) => (
                      <SelectItem key={r.id} value={r.id.toString()}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
