import { BottomNav } from "@/components/bottom-nav";
import { Loading } from "@/components/loading";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";

export default function MoreLoading() {
  return (
    <PocketScreen top={<ScreenTitle>Lainnya</ScreenTitle>} nav={<BottomNav />}>
      <Loading>Memuat</Loading>
    </PocketScreen>
  );
}
