import { BottomNav } from "@/components/bottom-nav";
import { Loading } from "@/components/loading";
import { PocketScreen } from "@/components/pocket-screen";
import { HistoryPlaceholder } from "./history-placeholder";

export default function HistoryLoading() {
  return (
    <PocketScreen top={<HistoryPlaceholder />} nav={<BottomNav />}>
      <Loading>Memuat</Loading>
    </PocketScreen>
  );
}
