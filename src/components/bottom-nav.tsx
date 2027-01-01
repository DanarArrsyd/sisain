"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, type ReactNode } from "react";
import styles from "./bottom-nav.module.css";
import { openNumberKeyboard } from "./keyboard";

function Icon({ active, children, face }: { active: boolean; children: ReactNode; face?: ReactNode }) {
  return (
    <svg className={active ? styles.filled : styles.outline} width="26" height="26" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
      {face && <g className={styles.face}>{face}</g>}
    </svg>
  );
}

const corners = [[4, 4], [13.5, 4], [4, 13.5], [13.5, 13.5]] as const;

let shown = false;
/** Penanda bahwa pengguna sudah punya akses ke menu. Di server dan saat app baru dibuka selalu false. */
export const navWasShown = () => shown;

/** Menu bertambah mengikuti potongan yang sudah jadi. */
export function BottomNav() {
  const path = usePathname();
  useEffect(() => {
    shown = true;
  }, []);
  const items = [
    { href: "/app", label: "Beranda", icon: <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7z" />, face: <path d="M8 10h2.5M13.5 10H16" /> },
    { href: "/app/tagihan", label: "Tagihan", icon: <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />, face: <path d="M9.5 8.5h5M9.5 12.5h5" /> },
    { href: "/app/lainnya", label: "Lainnya", icon: corners.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="6.5" height="6.5" rx="2" />) },
  ];
  return (
    <nav className={styles.nav} aria-label="Menu utama">
      {items.map(({ href, label, icon, face }, index) => {
        // Riwayat adalah lanjutan dari Beranda.
        const active = path === href || (href === "/app" && path === "/app/riwayat");
        return (
          <Fragment key={href}>
            {index === 2 && (
              <>
                <Link href="/app/catat" className={styles.record} onClick={openNumberKeyboard}>
                  <span className={styles.coin}>
                    <svg width="30" height="30" viewBox="0 0 24 24" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </span>
                  Catat
                </Link>
                {/* Tempat Rencana, supaya koin Catat tetap di tengah. */}
                <span />
              </>
            )}
            <Link href={href} className={active ? styles.active : styles.item} aria-current={active ? "page" : undefined}>
              <Icon active={active} face={face}>
                {icon}
              </Icon>
              {label}
            </Link>
          </Fragment>
        );
      })}
    </nav>
  );
}
