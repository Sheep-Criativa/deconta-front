import type { ParsedOfx, ParsedTransaction } from "../types/import.types";

const MAX_DESCRIPTION = 200;
const MAX_NOTES = 200;

let idCounter = 0;
function generateId(): string {
  idCounter += 1;
  return `tmp-${Date.now().toString(36)}-${idCounter}`;
}

/**
 * Decodifica o arquivo respeitando o encoding declarado. Bancos brasileiros
 * costumam exportar em Windows-1252 (OFX 1.x), então é o fallback.
 */
export function decodeOfxBuffer(buffer: ArrayBuffer): string {
  const head = new TextDecoder("latin1").decode(buffer.slice(0, 600));
  const declaresUtf8 =
    /CHARSET:\s*(UTF-?8)/i.test(head) ||
    /ENCODING:\s*UTF-?8/i.test(head) ||
    /encoding=["']utf-?8["']/i.test(head);

  if (declaresUtf8) {
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    } catch {
      // Declarou UTF-8 mas não é válido: cai para Windows-1252
    }
  }
  return new TextDecoder("windows-1252").decode(buffer);
}

function decodeEntities(value: string): string {
  return value
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/gi, "&");
}

/** Valor de uma tag, tanto em SGML (sem fechamento) quanto em XML. */
function tagValue(block: string, tag: string): string | null {
  const match = new RegExp(`<${tag}>([^<\\r\\n]*)`, "i").exec(block);
  if (!match) return null;
  const value = decodeEntities(match[1].trim());
  return value === "" ? null : value;
}

/** Converte "-1.234,56", "1234.56" ou "-150.00" em número. */
export function parseOfxAmount(raw: string): number {
  let value = raw.replace(/\s/g, "");
  const lastComma = value.lastIndexOf(",");
  const lastDot = value.lastIndexOf(".");

  if (lastComma > -1 && lastDot > -1) {
    // O último separador é o decimal; o outro é de milhar
    value =
      lastComma > lastDot
        ? value.replace(/\./g, "").replace(",", ".")
        : value.replace(/,/g, "");
  } else if (lastComma > -1) {
    value = value.replace(",", ".");
  }
  return Number(value);
}

/**
 * DTPOSTED vem como YYYYMMDD[HHMMSS[.XXX]][offset:TZ]. Só o dia importa: fixamos
 * meio-dia UTC para que nenhum fuso horário desloque a data.
 */
export function parseOfxDate(raw: string): string | null {
  const match = /^(\d{4})(\d{2})(\d{2})/.exec(raw.trim());
  if (!match) return null;
  const [, year, month, day] = match;
  const date = new Date(`${year}-${month}-${day}T12:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  if (date.toISOString().slice(0, 10) !== `${year}-${month}-${day}`) return null;
  return date.toISOString();
}

// Em extrato de cartão, o pagamento da fatura anterior vem como crédito: não é lançamento novo
const CARD_BILL_PAYMENT = /pagamento\s+(recebido|efetuado|de\s+fatura|fatura)|pgto\.?\s+(fatura|cartao|cartão)|pagto\.?\s+(fatura|cartao|cartão)|pagamento\s+on\s*line|payment\s+received/i;

export function parseOfx(content: string): ParsedOfx {
  if (!/<OFX[>\s]/i.test(content)) {
    throw new Error("Arquivo OFX inválido: tag <OFX> não encontrada");
  }

  const isCreditCard = /<CCSTMTRS>|<CREDITCARDMSGSRSV1>/i.test(content);
  const warnings: string[] = [];

  // Cada STMTTRN vai até o seu fechamento, o próximo STMTTRN ou o fim da lista
  const blockRegex =
    /<STMTTRN>([\s\S]*?)(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>|$)/gi;

  const transactions: ParsedTransaction[] = [];
  const seenFitIds = new Set<string>();
  let skipped = 0;
  let index = 0;

  for (const match of content.matchAll(blockRegex)) {
    index += 1;
    const block = match[1];

    const rawAmountText = tagValue(block, "TRNAMT");
    const date = parseOfxDate(tagValue(block, "DTPOSTED") ?? "");
    const rawAmount = rawAmountText === null ? NaN : parseOfxAmount(rawAmountText);

    if (!date || !Number.isFinite(rawAmount)) {
      warnings.push(`Transação ${index} ignorada: data ou valor inválido.`);
      skipped += 1;
      continue;
    }
    if (rawAmount === 0) {
      warnings.push(`Transação ${index} ignorada: valor zerado.`);
      skipped += 1;
      continue;
    }

    // O sinal do valor é a fonte confiável; TRNTYPE só quando o valor não decide
    const type = rawAmount < 0 ? "EXPENSE" : "INCOME";

    const fitId = tagValue(block, "FITID");
    const name = tagValue(block, "NAME") ?? tagValue(block, "PAYEE");
    const memo = tagValue(block, "MEMO");

    if (
      isCreditCard &&
      type === "INCOME" &&
      CARD_BILL_PAYMENT.test(`${name ?? ""} ${memo ?? ""}`)
    ) {
      warnings.push(`Pagamento de fatura anterior ignorado: ${(name ?? memo ?? "").slice(0, 60)}.`);
      skipped += 1;
      continue;
    }
    const description = (name ?? memo ?? "Sem descrição").slice(0, MAX_DESCRIPTION);
    const notes = name && memo && memo !== name ? memo.slice(0, MAX_NOTES) : null;

    const isRepeatedFitId = fitId !== null && seenFitIds.has(fitId);
    if (fitId) seenFitIds.add(fitId);

    transactions.push({
      id: generateId(),
      description,
      amount: Math.abs(rawAmount),
      rawAmount,
      date,
      type,
      status: "CONFIRMED",
      notes,
      fitId,
      responsibleId: null,
      isDuplicate: isRepeatedFitId,
      included: !isRepeatedFitId,
    });
  }

  if (transactions.length === 0 && skipped === 0) {
    throw new Error("Nenhuma transação encontrada no arquivo");
  }

  return { transactions, warnings, isCreditCard };
}

export async function parseOfxFile(file: File): Promise<ParsedOfx> {
  return parseOfx(decodeOfxBuffer(await file.arrayBuffer()));
}
