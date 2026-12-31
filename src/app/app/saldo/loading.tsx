import { Loading } from "@/components/loading";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";

export default function AccountsLoading() {
  return (
    <PocketScreen top={<ScreenTitle back="/app/lainnya">Akun dan saldo</ScreenTitle>}>
      <Loading>Memuat</Loading>
    </PocketScreen>
  );
}
