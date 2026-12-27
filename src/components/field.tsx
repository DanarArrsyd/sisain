"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { formatRupiah, parseAmountInput } from "@/domain/money";
import styles from "./field.module.css";

type FieldProps = { label: string; hint?: string; error?: string };
type ControlProps = { id: string; className: string | undefined; "aria-invalid": boolean; "aria-describedby": string | undefined };

function Field({ label, hint, error, children }: FieldProps & { children: (props: ControlProps) => ReactNode }) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      {children({
        id,
        className: styles.input,
        "aria-invalid": Boolean(error),
        "aria-describedby": error || hint ? noteId : undefined,
      })}
      {(error || hint) && (
        <p id={noteId} className={error ? styles.error : styles.hint}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

const digitCount = (text: string) => text.replace(/\D/g, "").length;

/** Nominal disimpan sebagai integer. Titik ribuan hanya tampilan. */
export function AmountInput({ value, onChange, ...field }: FieldProps & { value: number; onChange: (value: number) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const digitsAfterCaret = useRef<number | null>(null);
  const text = formatRupiah(value);

  // Titik ribuan bergeser saat mengetik, jadi kursor dikembalikan berdasarkan jumlah angka di kanannya.
  useLayoutEffect(() => {
    if (digitsAfterCaret.current === null || !input.current) return;
    let position = text.length;
    for (let left = digitsAfterCaret.current; left > 0 && position > 2; position--) {
      if (/\d/.test(text[position - 1]!)) left--;
    }
    // Di belakang titik, tombol hapus hanya mengenai titiknya dan angkanya tidak berubah.
    if (text[position - 1] === ".") position--;
    input.current.setSelectionRange(position, position);
    digitsAfterCaret.current = null;
  });

  return (
    <Field {...field}>
      {(props) => (
        <input
          {...props}
          ref={input}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={text}
          onChange={({ currentTarget }) => {
            const caret = currentTarget.selectionStart ?? currentTarget.value.length;
            digitsAfterCaret.current = digitCount(currentTarget.value.slice(caret));
            onChange(parseAmountInput(currentTarget.value) ?? value);
          }}
        />
      )}
    </Field>
  );
}

export function DateInput({ value, min, onChange, ...field }: FieldProps & { value: string; min?: string; onChange: (value: string) => void }) {
  return (
    <Field {...field}>
      {(props) => (
        <input {...props} type="date" value={value} min={min} onChange={({ currentTarget }) => onChange(currentTarget.value)} />
      )}
    </Field>
  );
}
