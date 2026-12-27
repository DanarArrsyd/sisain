import Image from "next/image";
import { ErrorNotice } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { ForgetSavedData } from "./forget-saved-data";
import styles from "./login-screen.module.css";

const messages = {
  gagal: "Login belum berhasil. Periksa internet, lalu coba lagi.",
  batal: "Login dibatalkan. Akun Google diperlukan untuk memakai Sisain.",
};

export function LoginScreen({ result }: { result?: keyof typeof messages }) {
  return (
    <PocketScreen
      variant="tall"
      top={
        <>
          <p className={styles.wordmark}>sisain</p>
          <h1 className={styles.tagline}>
            Jajan boleh,
            <br />
            sisain juga.
          </h1>
          <Image className={styles.mascot} src="/brand/si-sisa.svg" alt="" width={210} height={210} priority />
        </>
      }
    >
      <ForgetSavedData />
      <div className={styles.spacer} />
      {result && (
        <div className={styles.notice}>
          <ErrorNotice>{messages[result]}</ErrorNotice>
        </div>
      )}
      <p className={styles.intro}>Catat uang dari HP. Datanya tetap di Google Sheet milik sendiri.</p>
      <form action="/auth/google" method="post">
        <button className={styles.google} type="submit">
          <Image src="/brand/google-g.png" alt="" width={20} height={20} unoptimized />
          Lanjutkan dengan Google
        </button>
      </form>
      <p className={styles.terms}>
        Gratis, tanpa iklan. Dengan melanjutkan, ketentuan dan kebijakan privasi Sisain berlaku.
      </p>
    </PocketScreen>
  );
}
