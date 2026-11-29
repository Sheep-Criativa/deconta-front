import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { isAxiosError } from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  updateStatement,
  type Statement,
  type StatementStatus,
} from "../services/credit-card.service";

const labelClass = "text-xs font-black uppercase tracking-widest text-zinc-400";
const inputClass = "h-11 rounded-xl bg-zinc-50 border-zinc-200 font-medium focus-visible:ring-emerald-500";

const STATUS_OPTIONS: { value: StatementStatus; label: string }[] = [
  { value: "OPEN", label: "Aberta" },
  { value: "CLOSED", label: "Fechada" },
  { value: "PARTIALLY_PAID", label: "Parcialmente paga" },
  { value: "PAID", label: "Paga" },
];

const toInput = (iso: string) => format(parseISO(iso), "yyyy-MM-dd");

interface EditStatementDialogProps {
  statement: Statement | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (statement: Statement) => void;
}

export function EditStatementDialog({ statement, open, onOpenChange, onSaved }: EditStatementDialogProps) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<StatementStatus>("OPEN");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!statement || !open) return;
    setStartDate(toInput(statement.startDate));
    setEndDate(toInput(statement.endDate));
    setDueDate(toInput(statement.dueDate));
    setStatus(statement.status.trim() as StatementStatus);
  }, [statement, open]);

  const invalidRange = !!startDate && !!endDate && startDate > endDate;
  const canSave = !!startDate && !!endDate && !!dueDate && !invalidRange && !saving;

  async function handleSave() {
    if (!statement) return;
    setSaving(true);
    try {
      const updated = await updateStatement(statement.id, {
        accountId: statement.accountId,
        status,
        startDate: new Date(`${startDate}T00:00:00`).toISOString(),
        endDate: new Date(`${endDate}T23:59:59.999`).toISOString(),
        dueDate: new Date(`${dueDate}T00:00:00`).toISOString(),
      });
      toast.success("Fatura atualizada!");
      onSaved(updated);
      onOpenChange(false);
    } catch (error) {
      const message = isAxiosError(error) ? error.response?.data?.error : null;
      toast.error(typeof message === "string" ? message : "Erro ao atualizar fatura.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px] bg-white rounded-3xl border-none shadow-2xl p-8">
        <DialogHeader className="mb-2">
          <DialogTitle className="text-2xl font-black text-zinc-900 tracking-tight">
            Editar fatura
          </DialogTitle>
          <DialogDescription className="text-zinc-400 text-sm font-medium">
            Ajuste o período, o vencimento ou o status. Os lançamentos acompanham o novo vencimento.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="stmt-start" className={labelClass}>Início</label>
              <Input id="stmt-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputClass} />
            </div>
            <div className="space-y-2">
              <label htmlFor="stmt-end" className={labelClass}>Fechamento</label>
              <Input id="stmt-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputClass} />
            </div>
          </div>
          {invalidRange && (
            <p className="text-xs font-bold text-rose-500">A data inicial não pode ser maior que o fechamento.</p>
          )}

          <div className="space-y-2">
            <label htmlFor="stmt-due" className={labelClass}>Vencimento</label>
            <Input id="stmt-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
          </div>

          <div className="space-y-2">
            <label htmlFor="stmt-status" className={labelClass}>Status</label>
            <Select value={status} onValueChange={(v) => setStatus(v as StatementStatus)}>
              <SelectTrigger id="stmt-status" className="h-11 w-full rounded-xl bg-zinc-50 border-zinc-200 font-medium">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-white rounded-xl shadow-lg border-zinc-100">
                {STATUS_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={handleSave}
            disabled={!canSave}
            className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-600/20 transition-all active:scale-95"
          >
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar alterações
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
