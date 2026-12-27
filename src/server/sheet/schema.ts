/** Satu-satunya tempat nama tab, kolom, dan pilihan di Google Sheet pengguna. */
export const SCHEMA_VERSION = 1;

type Choice = { list: readonly string[] } | { from: "Akun" | "Kategori" };
export type Column = {
  name: string;
  width: number;
  type: "text" | "date" | "time" | "amount" | "count" | "boolean" | "choice";
  choice?: Choice;
  /** Nominal transaksi harus lebih dari 0. Saldo dan sisa boleh 0 atau negatif. */
  positive?: boolean;
  /** Diisi app. Mengeditnya memunculkan peringatan. */
  managed?: boolean;
};
export type Tab = { sheetId: number; title: string; columns: readonly Column[]; managed?: boolean; hidden?: boolean };

const id: Column = { name: "id", width: 120, type: "text", managed: true };
const text = (name: string, width = 140): Column => ({ name, width, type: "text" });
const date = (name: string): Column => ({ name, width: 130, type: "date" });
const amount = (name: string, positive = false): Column => ({ name, width: 130, type: "amount", positive });
const boolean = (name: string): Column => ({ name, width: 120, type: "boolean" });
const choice = (name: string, options: Choice, width = 130): Column => ({ name, width, type: "choice", choice: options });

export const DASHBOARD = { sheetId: 1, title: "Dashboard" };

export const tabs = {
  transactions: {
    sheetId: 2,
    title: "Transaksi",
    columns: [
      id,
      date("tanggal"),
      choice("jenis", { list: ["Masuk", "Keluar", "Pindah", "Refund", "Sisih", "Lepas"] }, 110),
      amount("nominal", true),
      choice("akun_asal", { from: "Akun" }),
      choice("akun_tujuan", { from: "Akun" }),
      choice("kategori", { from: "Kategori" }),
      choice("metode", { list: ["Cash", "QRIS", "Debit", "Transfer", "E-wallet", "Paylater"] }, 110),
      { name: "jam", width: 80, type: "time" },
      text("kaitan"),
      text("grup"),
      boolean("mulai_periode"),
      text("catatan", 220),
      { ...text("cek", 180), managed: true },
    ],
  },
  accounts: {
    sheetId: 3,
    title: "Akun",
    columns: [
      text("nama", 180),
      choice("tipe", { list: ["bank", "tunai", "ewallet", "utang", "piutang", "titipan", "dititip"] }),
      amount("saldo_awal"),
      { ...date("tanggal_saldo_awal"), width: 160 },
      boolean("ikut_dihitung"),
    ],
  },
  categories: {
    sheetId: 4,
    title: "Kategori",
    columns: [text("nama", 180), choice("arah", { list: ["masuk", "keluar"] }), amount("budget")],
  },
  bills: {
    sheetId: 5,
    title: "Tagihan",
    columns: [id, text("nama", 180), amount("nominal", true), { ...date("tanggal_jatuh_tempo"), width: 170 }, boolean("aktif")],
  },
  installments: {
    sheetId: 6,
    title: "Cicilan",
    columns: [
      id,
      text("transaksi_id"),
      { name: "ke", width: 70, type: "count" },
      amount("pokok"),
      amount("biaya"),
      date("jatuh_tempo"),
      choice("status", { list: ["Belum dibayar", "Lunas"] }),
    ],
  },
  debts: {
    sheetId: 7,
    title: "Utang Piutang",
    columns: [
      id,
      text("orang", 180),
      choice("arah", { list: ["utang", "piutang"] }),
      amount("nominal", true),
      date("jatuh_tempo"),
      amount("sisa"),
    ],
  },
  plans: {
    sheetId: 8,
    title: "Rencana",
    columns: [
      id,
      text("nama", 180),
      choice("tipe", { list: ["Tabungan", "Iuran", "Event"] }),
      amount("target"),
      date("tenggat"),
      amount("jatah_periode"),
    ],
  },
  // Kolomnya ditentukan di tahap 5, saat Rencana bersama dibuat.
  sharedPlans: { sheetId: 9, title: "Rencana Bersama", columns: [], managed: true },
  meta: { sheetId: 10, title: "_meta", columns: [text("kunci"), text("nilai")], managed: true, hidden: true },
} as const satisfies Record<string, Tab>;

/** Akun pertama setiap pengguna. Nilainya ditulis sama persis di kolom nama dan tipe. */
export const firstAccounts = { bank: { nama: "M-Banking", tipe: "bank" }, cash: { nama: "Cash", tipe: "tunai" } } as const;

export const metaKeys = { schemaVersion: "versi_skema", nextPayday: "perkiraan_gajian" } as const;

export const defaultCategories: readonly (readonly [name: string, direction: "masuk" | "keluar"])[] = [
  ["Makan", "keluar"],
  ["Transport", "keluar"],
  ["Belanja", "keluar"],
  ["Kos", "keluar"],
  ["Tagihan", "keluar"],
  ["Tidak tercatat", "keluar"],
  ["Gaji", "masuk"],
  ["Jualan", "masuk"],
  ["Tidak tercatat", "masuk"],
];
