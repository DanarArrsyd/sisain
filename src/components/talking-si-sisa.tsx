"use client";

import { useEffect, useRef, useState } from "react";
import { SiSisa } from "./si-sisa";
import styles from "./talking-si-sisa.module.css";

const SPEECH_MS = 5_000;

/** Ucapannya berganti sendiri sampai yang terakhir. Disentuh, Si Sisa melompat dan lanjut ke ucapan berikutnya. */
export function TalkingSiSisa({ texts }: { texts: readonly string[] }) {
  const button = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(0);
  const [jumps, setJumps] = useState(0);
  const last = texts.length - 1;
  const shown = Math.min(index, last);
  const text = texts[shown];

  useEffect(() => {
    if (shown >= last || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      const { bottom } = button.current!.getBoundingClientRect();
      if (document.visibilityState === "visible" && bottom > 0) setIndex(shown + 1);
    }, SPEECH_MS);
    return () => clearInterval(timer);
  }, [shown, last]);

  // Bernapas dan berkedip berhenti saat Si Sisa tidak terlihat, supaya hemat baterai.
  useEffect(() => {
    const element = button.current!;
    const observer = new IntersectionObserver(([entry]) => element.toggleAttribute("data-hidden", !entry!.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <button
        ref={button}
        className={styles.mascot}
        type="button"
        aria-label="Ajak Si Sisa bicara"
        onClick={() => {
          setJumps(jumps + 1);
          if (texts.length) setIndex((shown + 1) % texts.length);
        }}
      >
        <span key={jumps} className={jumps ? styles.jump : undefined}>
          <SiSisa size={112} />
        </span>
      </button>
      {text && (
        <p key={`${shown}-${text}`} className={styles.bubble}>
          {text}
          <svg className={styles.tail} width="14" height="18" viewBox="0 0 14 18" aria-hidden="true">
            <path d="M0 0L14 11L0 18Z" />
          </svg>
        </p>
      )}
    </>
  );
}
