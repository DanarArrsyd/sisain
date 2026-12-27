import { PocketScreen } from "@/components/pocket-screen";
import styles from "./account-screen.module.css";

export function AccountScreen({ email }: { email: string }) {
  return (
    <PocketScreen top={<h1 className={styles.title}>Akun Google</h1>}>
      <h2 className={styles.email}>{email}</h2>
      <form action="/auth/logout" method="post">
        <button className={styles.row} type="submit">
          Keluar
          <svg className={styles.chevron} width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6l6 6-6 6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </form>
    </PocketScreen>
  );
}
