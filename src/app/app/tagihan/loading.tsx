import { BottomNav } from "@/components/bottom-nav";
import { Loading } from "@/components/loading";
import { PocketScreen } from "@/components/pocket-screen";
import { BillsPlaceholder } from "./bills-placeholder";

export default function BillsLoading() {
  return (
    <PocketScreen top={<BillsPlaceholder />} nav={<BottomNav />}>
      <Loading>Memuat</Loading>
    </PocketScreen>
  );
}
