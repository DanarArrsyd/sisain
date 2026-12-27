import "server-only";
import { callGoogle } from "@/server/google/api";
import { currentEndpoints } from "@/server/google/endpoints";
import { readTable, type Table } from "./table";

export async function readTabs(token: string, spreadsheetId: string, titles: readonly string[]): Promise<Table[]> {
  const query = new URLSearchParams({ valueRenderOption: "UNFORMATTED_VALUE", majorDimension: "ROWS" });
  for (const title of titles) query.append("ranges", `'${title}'!A1:Z`);
  const { valueRanges } = await callGoogle<{ valueRanges: { values?: (string | number | boolean)[][] }[] }>(
    `${currentEndpoints().sheets}/spreadsheets/${spreadsheetId}/values:batchGet?${query}`,
    token,
  );
  return valueRanges.map(({ values }) => readTable(values));
}
