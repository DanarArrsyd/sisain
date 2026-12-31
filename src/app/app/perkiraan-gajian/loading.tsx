import { Loading } from "@/components/loading";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";

export default function PaydayLoading() {
  return (
    <PocketScreen top={<ScreenTitle back="/app/lainnya">Perkiraan gajian</ScreenTitle>}>
      <Loading>Memuat</Loading>
    </PocketScreen>
  );
}
