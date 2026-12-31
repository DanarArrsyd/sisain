import { balanceChange, newestFirst, type Ledger, type Transaction, type TransactionKind } from "./ledger.ts";

export type HistoryKind = "all" | "out" | "in" | "move";
export type HistoryQuery = { from: string; to: string; kind: HistoryKind; account: string | null; category: string | null; search: string };
/** Baris pertama adalah baris utamanya. Saldo hanya ada saat satu akun dipilih, dan sudah memuat semua baris kejadian itu. */
export type HistoryEvent = { rows: Transaction[]; balance: number | null };
export type HistoryDay = { date: string; out: number; in: number; events: HistoryEvent[] };
export type History = { out: number; in: number; count: number; days: HistoryDay[] };

/** Tanpa filter selain rentang. */
export const everything = { kind: "all", account: null, category: null, search: "" } as const;

const fallback: Record<TransactionKind, string> = { income: "Uang masuk", expense: "Belanja", transfer: "Pindah", refund: "Refund", setAside: "Sisih", release: "Lepas" };
/** Belanja disebut kategorinya, dan yang lain disebut catatannya, seperti "Tarik tunai". */
export const transactionTitle = ({ kind, category, note }: Transaction) => (kind === "expense" ? category : (note ?? category)) ?? fallback[kind];

/** Refund mengurangi total Keluar, jadi ikut di pilihan yang sama. Sisih dan Lepas hanya ada di Semua. */
const kinds: Record<Exclude<HistoryKind, "all">, readonly TransactionKind[]> = { out: ["expense", "refund"], in: ["income"], move: ["transfer"] };

/** Terbaru di atas. Baris dengan grup dan tanggal yang sama menjadi satu kejadian, di tempat baris terbarunya. */
export function groupEvents(transactions: readonly Transaction[]): Transaction[][] {
  const events: Transaction[][] = [];
  const groups = new Map<string, Transaction[]>();
  for (const transaction of newestFirst(transactions)) {
    const key = transaction.group === null ? null : `${transaction.date} ${transaction.group}`;
    const known = key === null ? undefined : groups.get(key);
    if (known) {
      known.push(transaction);
      continue;
    }
    const event = [transaction];
    events.push(event);
    if (key !== null) groups.set(key, event);
  }
  const isMain = ({ kind }: Transaction) => Number(kind === "transfer");
  return events.map((rows) => rows.reverse().sort((a, b) => isMain(b) - isMain(a)));
}

function totals(rows: readonly Transaction[]): { out: number; in: number } {
  const sum = (kind: TransactionKind) => rows.reduce((total, row) => (row.kind === kind ? total + row.amount : total), 0);
  return { out: sum("expense") - sum("refund"), in: sum("income") };
}

/** Aturannya di bagian "Riwayat" di docs/RULES.md. */
export function history({ accounts, transactions }: Pick<Ledger, "accounts" | "transactions">, query: HistoryQuery): History {
  const { from, to, kind, account, category } = query;
  const events: HistoryEvent[] = groupEvents(transactions).map((rows) => ({ rows, balance: null }));

  // Dihitung dari semua transaksi akun itu sebelum disaring, mulai dari yang paling lama.
  if (account !== null) {
    let balance = accounts.find(({ name }) => name === account)?.openingBalance ?? 0;
    for (const event of [...events].reverse()) {
      for (const row of event.rows) balance += balanceChange(row, account);
      event.balance = balance;
    }
  }

  const search = query.search.trim().toLowerCase();
  const isFound = (row: Transaction) => [transactionTitle(row), row.category, row.note].some((text) => text?.toLowerCase().includes(search));
  const keep = (list: readonly HistoryEvent[], test: (row: Transaction) => boolean) =>
    list.map((event) => ({ ...event, rows: event.rows.filter(test) })).filter(({ rows }) => rows.length > 0);

  const matching = keep(
    events.filter(({ rows }) => rows[0]!.date >= from && rows[0]!.date <= to && (search === "" || rows.some(isFound))),
    (row) => (account === null || row.from === account || row.to === account) && (category === null || row.category === category),
  );
  const shown = kind === "all" ? matching : keep(matching, (row) => kinds[kind].includes(row.kind));

  const days = new Map<string, HistoryEvent[]>();
  for (const event of shown) {
    const { date } = event.rows[0]!;
    const day = days.get(date);
    if (day) day.push(event);
    else days.set(date, [event]);
  }
  return {
    ...totals(matching.flatMap(({ rows }) => rows)),
    count: shown.length,
    days: [...days].map(([date, list]) => ({ date, ...totals(list.flatMap(({ rows }) => rows)), events: list })),
  };
}

/** Memotong daftar yang panjang. Total harinya tetap dari seluruh hari itu. */
export function firstEvents(days: readonly HistoryDay[], limit: number): HistoryDay[] {
  const result: HistoryDay[] = [];
  let left = limit;
  for (const day of days) {
    if (left <= 0) break;
    result.push({ ...day, events: day.events.slice(0, left) });
    left -= day.events.length;
  }
  return result;
}
