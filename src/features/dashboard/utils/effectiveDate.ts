interface HasDateLike {
  date: string;
  paymentDate?: string | null;
}

// Data efetiva de uma transação: `paymentDate` quando existe, senão `date`.
export function effectiveDateOf(tx: HasDateLike): string {
  return tx.paymentDate ?? tx.date;
}

interface LedgerTx extends HasDateLike {
  accountId: number | null;
  statementId?: number | null;
}

interface AccountLike {
  id: number;
  type: string;
}

/**
 * Visão "por competência" usada no Dashboard e no Calendário:
 *  - compra no cartão conta no DIA DA COMPRA (`date`), não no vencimento da fatura;
 *  - pagamento de fatura (lançamento ligado a uma fatura, mas feito numa conta que
 *    não é o cartão) é removido, pois as compras que ele quita já foram contadas;
 *  - demais transações seguem `paymentDate ?? date`.
 */
export function withCompetenceDates<T extends LedgerTx>(
  transactions: T[],
  accounts: AccountLike[],
): T[] {
  const cardIds = new Set(
    accounts.filter((a) => a.type.trim() === "CREDIT_CARD").map((a) => a.id),
  );

  return transactions
    .filter((tx) => !(tx.statementId != null && !cardIds.has(Number(tx.accountId))))
    .map((tx) =>
      tx.accountId != null && cardIds.has(Number(tx.accountId))
        ? { ...tx, paymentDate: tx.date }
        : tx,
    );
}
