"use client";

import { navWasShown } from "@/components/bottom-nav";
import { Loading } from "@/components/loading";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";

export default function AccountLoading() {
  return (
    <PocketScreen top={<ScreenTitle back={navWasShown() ? "/app/lainnya" : undefined}>Akun Google</ScreenTitle>}>
      <Loading>Memuat</Loading>
    </PocketScreen>
  );
}
