import { useRef, useState, type DragEvent } from "react";
import { AlertTriangle, ArrowRight, CreditCard, FileUp, Landmark, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { type Account, AccountType } from "@/features/dashboard/services/account.service";
import type { Responsible } from "@/features/dashboard/services/responsible.service";
import { getTransactions } from "@/features/dashboard/services/transaction.service";
import { parseOfxFile } from "../../parsers/ofx.parser";
import { markDuplicates } from "../../utils/deduplication";
import type { ImportSession } from "../../types/import.types";

const OWNER_RESPONSIBLE = "owner";

const labelClass = "text-xs font-black uppercase tracking-widest text-zinc-400";
const selectTriggerClass = "h-11 w-full rounded-xl bg-zinc-50 border-zinc-200 font-medium";
const selectContentClass = "bg-white rounded-xl shadow-lg border-zinc-100 max-h-60 overflow-y-auto";

interface UploadStepProps {
  session: ImportSession;
  accounts: Account[];
  responsibles: Responsible[];
  onSessionChange: (session: ImportSession) => void;
  onNext: () => void;
}

export function UploadStep({
  session,
  accounts,
  responsibles,
  onSessionChange,
  onNext,
}: UploadStepProps) {
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedAccount = accounts.find((a) => a.id === session.accountId);
  const accountIsCard = selectedAccount?.type.trim() === AccountType.CREDIT_CARD;
  const hasFile = session.transactions.length > 0;
  const typeMismatch = !!selectedAccount && hasFile && accountIsCard !== session.isCreditCard;
  const canContinue = session.accountId !== null && hasFile && !isParsing && !isChecking;

  async function handleFile(file: File) {
    if (!file.name.toLowerCase().endsWith(".ofx")) {
      setError("Apenas arquivos .ofx são aceitos");
      return;
    }

    setIsParsing(true);
    setError(null);
    try {
      const parsed = await parseOfxFile(file);
      if (parsed.transactions.length === 0) {
        setError("Nenhuma transação válida encontrada no arquivo");
        return;
      }
      onSessionChange({
        ...session,
        transactions: parsed.transactions,
        fileName: file.name,
        isCreditCard: parsed.isCreditCard,
        warnings: parsed.warnings,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao ler arquivo OFX. Verifique se o arquivo é válido.",
      );
    } finally {
      setIsParsing(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  async function handleNext() {
    if (!user || session.accountId === null) return;
    setIsChecking(true);
    try {
      const existing = await getTransactions(user.id);
      onSessionChange({
        ...session,
        transactions: markDuplicates(session.transactions, existing, session.accountId),
      });
    } catch (err) {
      console.error("Falha ao buscar transações existentes", err);
      toast.warning("Não foi possível verificar duplicatas. Revise as transações com atenção.");
    } finally {
      setIsChecking(false);
    }
    onNext();
  }

  return (
    <div className="bg-white rounded-3xl border border-zinc-100 p-6 space-y-6">
      <div>
        <h2 className="text-sm font-black uppercase tracking-widest text-zinc-400">
          Arquivo do extrato
        </h2>
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-label="Selecionar arquivo OFX"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-12 text-center cursor-pointer transition-all outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
          isDragging
            ? "border-emerald-400 bg-emerald-50"
            : hasFile
              ? "border-emerald-200 bg-emerald-50/50"
              : "border-zinc-200 bg-zinc-50/50 hover:border-emerald-300 hover:bg-emerald-50/40"
        }`}
      >
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
            hasFile ? "bg-emerald-100 text-emerald-600" : "bg-white text-zinc-400 border border-zinc-100"
          }`}
        >
          {isParsing ? <Loader2 size={24} className="animate-spin" /> : <FileUp size={24} />}
        </div>

        {hasFile ? (
          <div>
            <p className="font-black text-zinc-900">{session.fileName}</p>
            <p className="text-sm text-zinc-500 font-medium mt-0.5">
              {session.transactions.length} lançamentos encontrados
            </p>
            <p className="text-[11px] font-black text-emerald-600 mt-2 inline-flex items-center gap-1.5">
              <RefreshCw size={11} /> Trocar arquivo
            </p>
          </div>
        ) : (
          <div>
            <p className="font-black text-zinc-900">Arraste seu arquivo .ofx aqui</p>
            <p className="text-sm text-zinc-400 font-medium mt-0.5">ou clique para selecionar</p>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept=".ofx"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = "";
          }}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-600"
        >
          <AlertTriangle size={15} className="shrink-0" />
          {error}
        </div>
      )}

      {session.warnings.length > 0 && (
        <div className="flex gap-3 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-amber-700">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div className="text-xs font-medium space-y-0.5">
            <p className="font-black text-sm">Alguns lançamentos foram ignorados</p>
            {session.warnings.slice(0, 4).map((w) => (
              <p key={w}>{w}</p>
            ))}
            {session.warnings.length > 4 && <p>…e mais {session.warnings.length - 4} avisos.</p>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2 min-w-0">
          <label htmlFor="import-account" className={labelClass}>
            Conta ou cartão
          </label>
          <Select
            value={session.accountId?.toString() ?? ""}
            onValueChange={(value) => onSessionChange({ ...session, accountId: Number(value) })}
          >
            <SelectTrigger id="import-account" className={selectTriggerClass}>
              <SelectValue placeholder="Selecione..." />
            </SelectTrigger>
            <SelectContent className={selectContentClass}>
              {accounts
                .filter((a) => a.isActive)
                .map((a) => {
                  const isCard = a.type.trim() === AccountType.CREDIT_CARD;
                  const Icon = isCard ? CreditCard : Landmark;
                  return (
                    <SelectItem key={a.id} value={a.id.toString()}>
                      <span className="flex items-center gap-2">
                        <Icon size={13} className="text-zinc-400" />
                        {a.name}
                      </span>
                    </SelectItem>
                  );
                })}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 min-w-0">
          <label htmlFor="import-responsible" className={labelClass}>
            Responsável padrão
          </label>
          <Select
            value={session.responsibleId?.toString() ?? OWNER_RESPONSIBLE}
            onValueChange={(value) =>
              onSessionChange({
                ...session,
                responsibleId: value === OWNER_RESPONSIBLE ? null : Number(value),
              })
            }
          >
            <SelectTrigger id="import-responsible" className={selectTriggerClass}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className={selectContentClass}>
              <SelectItem value={OWNER_RESPONSIBLE}>
                Titular da conta{user?.name ? ` (${user.name.split(" ")[0]})` : ""}
              </SelectItem>
              {responsibles.map((r) => (
                <SelectItem key={r.id} value={r.id.toString()}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {typeMismatch && (
        <div className="flex gap-3 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-700">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <p>
            O arquivo parece ser de {session.isCreditCard ? "um cartão de crédito" : "uma conta bancária"},
            mas você selecionou {accountIsCard ? "um cartão de crédito" : "uma conta comum"}. Confira
            antes de continuar.
          </p>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          onClick={handleNext}
          disabled={!canContinue}
          className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-12 px-6 shadow-lg shadow-emerald-600/20 font-bold transition-all active:scale-95"
        >
          {isChecking ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : null}
          Revisar lançamentos
          {!isChecking && <ArrowRight className="ml-2 h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}
