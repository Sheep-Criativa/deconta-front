export type ImportTransactionType = "INCOME" | "EXPENSE";

export interface ParsedTransaction {
  id: string;                      // ID temporário local, só para a UI
  description: string;
  amount: number;                  // Sempre positivo
  rawAmount: number;               // Valor original do OFX (negativo = débito)
  date: string;                    // ISO 8601 (meio-dia UTC)
  type: ImportTransactionType;
  status: "CONFIRMED";
  notes: string | null;
  fitId: string | null;            // Identificador único do banco, quando existir
  responsibleId: number | null;    // null = usa o responsável padrão da importação
  isDuplicate: boolean;            // Marcado pelo sistema
  included: boolean;               // Será importada? (duplicadas começam desmarcadas)
}

export interface ParsedOfx {
  transactions: ParsedTransaction[];
  warnings: string[];
  isCreditCard: boolean;           // Extrato veio de CCSTMTRS (cartão)
}

export interface ImportSession {
  accountId: number | null;
  responsibleId: number | null;
  transactions: ParsedTransaction[];
  fileName: string;
  isCreditCard: boolean;
  warnings: string[];
}

export interface ImportConfirmPayload {
  userId: number;
  accountId: number;
  responsibleId: number | null;
  transactions: Array<{
    description: string | null;
    amount: number;
    date: string;
    type: ImportTransactionType;
    status: "CONFIRMED";
    notes: string | null;
    responsibleId?: number | null;
  }>;
}

export interface ImportedStatementSummary {
  id: number;
  dueDate: string;
  status: string;
  count: number;
}

export interface ImportResult {
  created: number;
  statements: ImportedStatementSummary[];
}

export const EMPTY_SESSION: ImportSession = {
  accountId: null,
  responsibleId: null,
  transactions: [],
  fileName: "",
  isCreditCard: false,
  warnings: [],
};
