"use client";

import { useEffect, type RefObject } from "react";

/**
 * Safari di iPhone hanya membuka keyboard langsung dari sentuhan. Input sementara ini membukanya saat tombol disentuh,
 * lalu fokusnya dipindahkan ke nominal begitu form tampil.
 */
export function openNumberKeyboard() {
  const input = document.createElement("input");
  input.inputMode = "numeric";
  input.setAttribute("aria-hidden", "true");
  input.tabIndex = -1;
  input.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;font-size:16px";
  document.body.append(input);
  input.focus({ preventScroll: true });
  input.addEventListener("blur", () => input.remove(), { once: true });
  setTimeout(() => input.remove(), 3_000);
}

/** Keyboard iPhone menutupi halaman tanpa mengecilkannya, jadi tinggi yang tertutup ditulis ke --keyboard. */
export function useKeyboardInset(target: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const measure = () => {
      const covered = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      target.current?.style.setProperty("--keyboard", `${Math.round(covered)}px`);
    };
    measure();
    viewport.addEventListener("resize", measure);
    viewport.addEventListener("scroll", measure);
    return () => {
      viewport.removeEventListener("resize", measure);
      viewport.removeEventListener("scroll", measure);
    };
  }, [target]);
}
