import { DASHBOARD, SCHEMA_VERSION, defaultCategories, metaKeys, tabs, type Column, type Tab } from "./schema.ts";

type Request = Record<string, unknown>;

// Sheets API tidak membaca CSS. Nilainya sama dengan design/tokens.css.
const hex = (value: string) => {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(value.slice(start, start + 2), 16) / 255);
  return { rgbColor: { red, green, blue } };
};
const color = {
  primary: hex("#1e6fd9"),
  primaryHover: hex("#185bb3"),
  primarySoft: hex("#e8f0fc"),
  onPrimary: hex("#ffffff"),
  ink: hex("#1b2733"),
  line: hex("#d9e1e8"),
  success: hex("#0f7a3a"),
  successSoft: hex("#e3f6e8"),
  danger: hex("#d11f1f"),
  dangerSoft: hex("#fdebec"),
};
const FONT = "Plus Jakarta Sans";

export const columnLetter = (index: number) => String.fromCharCode(65 + index);
const textCell = (value: string) => ({ userEnteredValue: { stringValue: value } });

const numberFormats: Partial<Record<Column["type"], { type: string; pattern: string }>> = {
  date: { type: "DATE", pattern: "yyyy-mm-dd" },
  time: { type: "TIME", pattern: 'hh"."mm' },
  amount: { type: "NUMBER", pattern: "#,##0" },
  count: { type: "NUMBER", pattern: "0" },
  text: { type: "TEXT", pattern: "@" },
};

// Rumus tanpa pemisah argumen, karena pemisahnya berbeda antar bahasa Sheet.
function condition(column: Column, cell: string) {
  const formula = (value: string) => ({ type: "CUSTOM_FORMULA", values: [{ userEnteredValue: value }] });
  switch (column.type) {
    case "date":
      return { type: "DATE_IS_VALID" };
    case "time":
      return formula(`=(${cell}>=0)*(${cell}<1)`);
    case "amount":
      return formula(column.positive ? `=(INT(${cell})=${cell})*(${cell}>0)` : `=INT(${cell})=${cell}`);
    case "count":
      return formula(`=(INT(${cell})=${cell})*(${cell}>0)`);
    case "boolean":
      // Bukan kotak centang: Google mengisi FALSE di semua baris, sehingga baris kosong terbaca berisi.
      return formula(`=ISLOGICAL(${cell})`);
    case "choice":
      if (!column.choice) return null;
      return "from" in column.choice
        ? { type: "ONE_OF_RANGE", values: [{ userEnteredValue: `=${column.choice.from}!$A$2:$A` }] }
        : { type: "ONE_OF_LIST", values: column.choice.list.map((value) => ({ userEnteredValue: value })) };
    default:
      return null;
  }
}

const messages: Partial<Record<Column["type"], string>> = {
  date: "Isi dengan tanggal, misalnya 2026-12-27.",
  // Di locale Indonesia, 12.40 dibaca sebagai teks dan 9.05 sebagai tanggal.
  time: "Isi jam dengan titik dua, misalnya 12:40.",
  amount: "Isi dengan angka bulat tanpa desimal.",
  count: "Isi dengan angka bulat lebih dari 0.",
  boolean: "Isi TRUE atau FALSE.",
  choice: "Pilih salah satu dari daftar.",
};

/** Lebar, format, dan validasi untuk isi satu kolom. */
function columnRequests(sheetId: number, column: Column, position: number): Request[] {
  const body = { sheetId, startRowIndex: 1, startColumnIndex: position, endColumnIndex: position + 1 };
  const requests: Request[] = [
    {
      updateDimensionProperties: {
        range: { sheetId, dimension: "COLUMNS", startIndex: position, endIndex: position + 1 },
        properties: { pixelSize: column.width },
        fields: "pixelSize",
      },
    },
  ];
  const numberFormat = numberFormats[column.type];
  if (numberFormat) {
    requests.push({ repeatCell: { range: body, cell: { userEnteredFormat: { numberFormat } }, fields: "userEnteredFormat.numberFormat" } });
  }
  const rule = condition(column, `${columnLetter(position)}2`);
  if (rule) {
    requests.push({
      setDataValidation: {
        range: body,
        rule: { condition: rule, strict: true, showCustomUi: true, inputMessage: messages[column.type] },
      },
    });
  }
  if (column.managed) {
    requests.push({
      addProtectedRange: { protectedRange: { range: body, warningOnly: true, description: "Diisi otomatis oleh Sisain" } },
    });
  }
  return requests;
}

const textFormat = { userEnteredFormat: { textFormat: { fontFamily: FONT, fontSize: 10, foregroundColorStyle: color.ink }, verticalAlignment: "MIDDLE" } };

/** Nama kolom beserta warnanya, mulai dari kolom tertentu. */
function headerRequests(sheetId: number, columns: readonly Column[], startColumn = 0): Request[] {
  const cells = (from: number, to: number) => ({ sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: from, endColumnIndex: to });
  return [
    {
      updateCells: {
        start: { sheetId, rowIndex: 0, columnIndex: startColumn },
        rows: [{ values: columns.map(({ name }) => textCell(name)) }],
        fields: "userEnteredValue",
      },
    },
    {
      repeatCell: {
        range: cells(startColumn, startColumn + columns.length),
        cell: {
          userEnteredFormat: {
            backgroundColorStyle: color.primary,
            textFormat: { fontFamily: FONT, fontSize: 10, bold: true, foregroundColorStyle: color.onPrimary },
            verticalAlignment: "MIDDLE",
          },
        },
        fields: "userEnteredFormat(backgroundColorStyle,textFormat,verticalAlignment)",
      },
    },
    ...columns.flatMap(({ type }, index) =>
      type === "amount" || type === "count"
        ? [
            {
              repeatCell: {
                range: cells(startColumn + index, startColumn + index + 1),
                cell: { userEnteredFormat: { horizontalAlignment: "RIGHT" } },
                fields: "userEnteredFormat.horizontalAlignment",
              },
            },
          ]
        : [],
    ),
  ];
}

/** Menambah kolom di kanan semua yang terpakai. Kolom kosong di ujung ikut bertambah, supaya tempatnya pasti ada. */
export function addColumnsRequests(sheetId: number, columns: readonly Column[], startColumn: number): Request[] {
  return [
    { appendDimension: { sheetId, dimension: "COLUMNS", length: columns.length } },
    {
      repeatCell: {
        range: { sheetId, startColumnIndex: startColumn, endColumnIndex: startColumn + columns.length },
        cell: textFormat,
        fields: "userEnteredFormat(textFormat,verticalAlignment)",
      },
    },
    ...columns.flatMap((column, index) => columnRequests(sheetId, column, startColumn + index)),
    ...headerRequests(sheetId, columns, startColumn),
  ];
}

function tabRequests(tab: Tab, index: number): Request[] {
  const { sheetId, columns } = tab;
  const requests: Request[] = [
    {
      addSheet: {
        properties: {
          sheetId,
          title: tab.title,
          index,
          hidden: tab.hidden ?? false,
          gridProperties: { rowCount: 1000, columnCount: Math.max(columns.length, 6), frozenRowCount: columns.length ? 1 : 0 },
        },
      },
    },
    {
      repeatCell: {
        range: { sheetId },
        cell: textFormat,
        fields: "userEnteredFormat(textFormat,verticalAlignment)",
      },
    },
  ];

  columns.forEach((column, position) => requests.push(...columnRequests(sheetId, column, position)));

  if (columns.length) {
    requests.push(...headerRequests(sheetId, columns), {
      addProtectedRange: {
        protectedRange: {
          range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
          warningOnly: true,
          description: "Nama kolom dibaca oleh Sisain",
        },
      },
    });
  }
  if (tab.managed) {
    requests.push({
      addProtectedRange: { protectedRange: { range: { sheetId }, warningOnly: true, description: "Diisi otomatis oleh Sisain" } },
    });
  }
  return requests;
}

function transactionColors(): Request[] {
  const { sheetId, columns } = tabs.transactions;
  const kind = columns.findIndex(({ name }) => name === "jenis");
  const check = columnLetter(columns.findIndex(({ name }) => name === "cek"));
  const kindRange = { sheetId, startRowIndex: 1, startColumnIndex: kind, endColumnIndex: kind + 1 };
  const byKind = (value: string, background: object, foreground: object) => ({
    ranges: [kindRange],
    booleanRule: {
      condition: { type: "TEXT_EQ", values: [{ userEnteredValue: value }] },
      format: { backgroundColorStyle: background, textFormat: { bold: true, foregroundColorStyle: foreground } },
    },
  });
  const rules = [
    byKind("Keluar", color.dangerSoft, color.danger),
    byKind("Masuk", color.successSoft, color.success),
    byKind("Refund", color.successSoft, color.success),
    ...["Pindah", "Sisih", "Lepas"].map((value) => byKind(value, color.primarySoft, color.primaryHover)),
    {
      ranges: [{ sheetId, startRowIndex: 1, endColumnIndex: columns.length }],
      booleanRule: {
        condition: { type: "CUSTOM_FORMULA", values: [{ userEnteredValue: `=LEN($${check}2)>0` }] },
        format: { backgroundColorStyle: color.dangerSoft },
      },
    },
  ];
  return rules.map((rule, index) => ({ addConditionalFormatRule: { rule, index } }));
}

/** Semua tab data dalam satu batch, jadi hasilnya lengkap atau tidak ada sama sekali. */
export function dataTabsRequests(defaultSheetId: number, timeZone: string): Request[] {
  const { categories, meta } = tabs;
  const requests = Object.values(tabs).flatMap((tab, index) => tabRequests(tab, index));
  // Semua tab dibuat lebih dulu, karena dropdown di Transaksi merujuk ke Akun dan Kategori.
  const isNewTab = (request: Request) => "addSheet" in request;
  return [
    { updateSpreadsheetProperties: { properties: { locale: "in_ID", timeZone }, fields: "locale,timeZone" } },
    ...requests.filter(isNewTab),
    ...requests.filter((request) => !isNewTab(request)),
    ...transactionColors(),
    {
      updateCells: {
        start: { sheetId: categories.sheetId, rowIndex: 1, columnIndex: 0 },
        rows: defaultCategories.map((row) => ({ values: row.map(textCell) })),
        fields: "userEnteredValue",
      },
    },
    {
      updateCells: {
        start: { sheetId: meta.sheetId, rowIndex: 1, columnIndex: 0 },
        rows: [{ values: [textCell(metaKeys.schemaVersion), textCell(String(SCHEMA_VERSION))] }],
        fields: "userEnteredValue",
      },
    },
    { deleteSheet: { sheetId: defaultSheetId } },
  ];
}

type Section = { row: number; column: number; title: string; headers: readonly string[]; labels?: readonly string[] };
const LEFT = 1;
const RIGHT = 6;
const sections: readonly Section[] = [
  { row: 3, column: LEFT, title: "Budget dan aktual", headers: ["Kategori", "Aktual", "Budget", "Sisa"] },
  { row: 3, column: RIGHT, title: "Arus kas periode ini", headers: ["Keterangan", "", "Nominal"], labels: ["Saldo awal", "Masuk", "Keluar", "Saldo akhir, semua akun"] },
  { row: 19, column: LEFT, title: "Pengeluaran per periode (juta rupiah)", headers: [] },
  { row: 19, column: RIGHT, title: "Saldo akun", headers: ["Akun", "Tipe", "Saldo"] },
  { row: 35, column: LEFT, title: "Rencana", headers: ["Nama", "Terkumpul", "Target", "Progres"] },
  { row: 35, column: RIGHT, title: "Harus dibayar", headers: ["Nama", "Jatuh tempo", "Nominal"] },
];

/** Hanya susunan. Rumus dan grafiknya dibuat di tahap 4, jadi tidak ada angka contoh di sini. */
export function dashboardRequests(): Request[] {
  const { sheetId, title } = DASHBOARD;
  const lastColumn = 10;
  const format = (range: object, userEnteredFormat: object, fields: string): Request => ({
    repeatCell: { range: { sheetId, ...range }, cell: { userEnteredFormat }, fields: `userEnteredFormat(${fields})` },
  });
  const write = (rowIndex: number, columnIndex: number, rows: readonly (readonly string[])[]): Request => ({
    updateCells: {
      start: { sheetId, rowIndex, columnIndex },
      rows: rows.map((row) => ({ values: row.map((value) => (value ? textCell(value) : {})) })),
      fields: "userEnteredValue",
    },
  });
  const widths = [28, 190, 130, 130, 140, 32, 190, 130, 140, 28];

  return [
    {
      addSheet: {
        properties: { sheetId, title, index: 0, gridProperties: { rowCount: 60, columnCount: lastColumn, hideGridlines: true } },
      },
    },
    ...widths.map((pixelSize, index) => ({
      updateDimensionProperties: {
        range: { sheetId, dimension: "COLUMNS", startIndex: index, endIndex: index + 1 },
        properties: { pixelSize },
        fields: "pixelSize",
      },
    })),
    format({}, { textFormat: { fontFamily: FONT, fontSize: 10, foregroundColorStyle: color.ink }, verticalAlignment: "MIDDLE" }, "textFormat,verticalAlignment"),
    format(
      { startRowIndex: 0, endRowIndex: 2 },
      { backgroundColorStyle: color.primary, textFormat: { fontFamily: FONT, fontSize: 18, bold: true, foregroundColorStyle: color.onPrimary }, verticalAlignment: "MIDDLE" },
      "backgroundColorStyle,textFormat,verticalAlignment",
    ),
    {
      updateDimensionProperties: {
        range: { sheetId, dimension: "ROWS", startIndex: 0, endIndex: 2 },
        properties: { pixelSize: 44 },
        fields: "pixelSize",
      },
    },
    write(0, LEFT, [["sisain"], ["Dashboard keuangan"]]),
    write(1, RIGHT + 2, [["Belum terisi"]]),
    format(
      { startRowIndex: 1, endRowIndex: 2, startColumnIndex: RIGHT + 2, endColumnIndex: RIGHT + 3 },
      { textFormat: { fontFamily: FONT, fontSize: 10, bold: true, foregroundColorStyle: color.onPrimary }, horizontalAlignment: "RIGHT" },
      "textFormat,horizontalAlignment",
    ),
    ...sections.flatMap(({ row, column, title: heading, headers, labels }) => {
      const requests = [
        write(row, column, [[heading]]),
        format(
          { startRowIndex: row, endRowIndex: row + 1, startColumnIndex: column, endColumnIndex: column + 1 },
          { textFormat: { fontFamily: FONT, fontSize: 13, bold: true, foregroundColorStyle: color.ink } },
          "textFormat",
        ),
      ];
      if (headers.length) {
        requests.push(
          write(row + 1, column, [headers]),
          format(
            { startRowIndex: row + 1, endRowIndex: row + 2, startColumnIndex: column, endColumnIndex: column + headers.length },
            { backgroundColorStyle: color.primary, textFormat: { fontFamily: FONT, fontSize: 10, bold: true, foregroundColorStyle: color.onPrimary } },
            "backgroundColorStyle,textFormat",
          ),
          format(
            { startRowIndex: row + 1, endRowIndex: row + 2, startColumnIndex: column + 1, endColumnIndex: column + headers.length },
            { horizontalAlignment: "RIGHT" },
            "horizontalAlignment",
          ),
        );
      }
      if (labels) requests.push(write(row + 2, column, labels.map((label) => [label])));
      return requests;
    }),
    { addProtectedRange: { protectedRange: { range: { sheetId }, warningOnly: true, description: "Diisi otomatis oleh Sisain" } } },
  ];
}
