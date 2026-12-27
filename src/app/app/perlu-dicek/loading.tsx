import { Loading } from "@/components/loading";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";

export default function IssuesLoading() {
  return (
    <PocketScreen top={<ScreenTitle back="/app">Perlu dicek</ScreenTitle>}>
      <Loading>Memuat</Loading>
    </PocketScreen>
  );
}
