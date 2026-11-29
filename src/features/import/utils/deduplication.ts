import type { Transaction } from "@/features/dashboard/services/transaction.service";
import type { ParsedTransaction } from "../types/import.types";

/** Chave de comparação: dia + tipo + valor em centavos. */
export function transactionKey(date: string, type: string, amount: number): string {
  return `${date.slice(0, 10)}|${type}|${Math.round(Math.abs(amount) * 100)}`;
}

/**
 * Marca como duplicadas as transações do arquivo que já existem na conta.
 * A descrição não entra na chave (o usuário costuma editá-la), então a conta é
 * por ocorrências: se existem 2 lançamentos iguais no banco e 3 no arquivo,
 * só os 2 primeiros do arquivo são marcados e o terceiro continua novo.
 */
export function markDuplicates(
  parsed: ParsedTransaction[],
  existing: Transaction[],
  accountId: number,
): ParsedTransaction[] {
  const available = new Map<string, number>();
  for (const t of existing) {
    if (t.accountId !== accountId) continue;
    const key = transactionKey(t.date, t.type, Number(t.amount));
    available.set(key, (available.get(key) ?? 0) + 1);
  }

  return parsed.map((t) => {
    // Repetição interna do arquivo (mesmo FITID) já vem marcada pelo parser
    if (t.isDuplicate && t.fitId) return t;

    const key = transactionKey(t.date, t.type, t.amount);
    const remaining = available.get(key) ?? 0;
    if (remaining > 0) {
      available.set(key, remaining - 1);
      return { ...t, isDuplicate: true, included: false };
    }
    return { ...t, isDuplicate: false, included: true };
  });
}
