interface HasDateLike {
  date: string;
  paymentDate?: string | null;
}

// Data efetiva para contabilização mensal.
// Para cartão de crédito o `paymentDate` é o vencimento da fatura
// (mês em que a compra é efetivamente paga). Para as demais contas
// o `paymentDate` coincide com a `date` da transação.
export function effectiveDateOf(tx: HasDateLike): string {
  return tx.paymentDate ?? tx.date;
}
