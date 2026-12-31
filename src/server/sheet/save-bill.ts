import "server-only";
import { checkBillEdit, checkNewBill, sameBill, type BillEditRequest, type BillField } from "@/domain/bills";
import type { SaveReply } from "@/domain/ledger-reply";
import type { SessionUser } from "@/server/auth/session";
import { addBillRequests, editBillRequests } from "./bill-rows";
import { changeLedger, type Current } from "./change-ledger";

const FULL = { invalid: "bill", problem: "Tab Tagihan sudah penuh. Hapus kolom tambahan di sebelah kanan, lalu simpan lagi." } as const;
const findBill = ({ ledger }: Current, id: string) => ledger.bills.find((bill) => bill.id === id);

export function saveBill(user: SessionUser, input: unknown): Promise<SaveReply<BillField>> {
  return changeLedger<BillField>(user, (current) => {
    const { tables, ledger, billRows, today } = current;
    const checked = checkNewBill(input, { today, categories: ledger.categories });
    if (!checked.ok) return { invalid: checked.field, problem: checked.problem };
    const { bill } = checked;
    // Dicari di baris mentah juga, supaya baris yang sudah diubah menjadi salah di Sheet tidak ditulis dobel.
    if (billRows.has(bill.id)) {
      const existing = findBill(current, bill.id);
      return existing && sameBill(existing, bill) ? "unchanged" : { error: "conflict" };
    }
    const requests = addBillRequests(tables, bill);
    if (!requests) return FULL;
    const isWritten = (after: Current) => {
      const written = findBill(after, bill.id);
      return written !== undefined && sameBill(written, bill);
    };
    return { requests, ledger: { ...ledger, bills: [...ledger.bills, bill] }, isWritten };
  });
}

const isEditRequest = (input: unknown): input is BillEditRequest => typeof (input as BillEditRequest | null)?.seen?.id === "string";

export async function editBill(user: SessionUser, input: unknown): Promise<SaveReply<BillField>> {
  if (!isEditRequest(input)) return { invalid: "bill", problem: "Perubahan tidak dikenal" };
  const { seen, draft } = input;
  return changeLedger<BillField>(user, (current) => {
    const { tables, ledger, billRows, today } = current;
    const bill = findBill(current, seen.id);
    if (!bill) return { mismatch: billRows.has(seen.id) ? "broken" : "missing" };
    const checked = checkBillEdit(bill, draft, { today, categories: ledger.categories });
    // Kiriman ulang yang jawabannya hilang: isinya sudah sesuai, jadi tidak ditulis lagi.
    if (checked.ok && sameBill(bill, checked.bill)) return "unchanged";
    if (!sameBill(bill, seen)) return { mismatch: "different" };
    if (!checked.ok) return { invalid: checked.field, problem: checked.problem };
    const requests = editBillRequests(tables, billRows.get(bill.id)!, checked.bill);
    if (!requests) return FULL;
    return {
      requests,
      ledger: null,
      isWritten: (after) => {
        const written = findBill(after, bill.id);
        return written !== undefined && sameBill(written, checked.bill) && [...billRows.keys()].every((id) => after.billRows.has(id));
      },
    };
  });
}
