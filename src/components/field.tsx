"use client";

import { useId, useLayoutEffect, useRef, type ChangeEvent, type ReactNode } from "react";
import { formatRupiah, parseAmountInput } from "@/domain/money";
import styles from "./field.module.css";
import hero from "./hero-amount.module.css";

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
function useAmountField(value: number, onChange: (value: number) => void, prefix: "Rp" | "") {
  const input = useRef<HTMLInputElement>(null);
  const digitsAfterCaret = useRef<number | null>(null);
  const text = formatRupiah(value).replace("Rp", prefix);

  // Titik ribuan bergeser saat mengetik, jadi kursor dikembalikan berdasarkan jumlah angka di kanannya.
  useLayoutEffect(() => {
    if (digitsAfterCaret.current === null || !input.current) return;
    let position = text.length;
    for (let left = digitsAfterCaret.current; left > 0 && position > prefix.length; position--) {
      if (/\d/.test(text[position - 1]!)) left--;
    }
    // Di belakang titik, tombol hapus hanya mengenai titiknya dan angkanya tidak berubah.
    if (text[position - 1] === ".") position--;
    input.current.setSelectionRange(position, position);
    digitsAfterCaret.current = null;
  });

  return {
    ref: input,
    type: "text",
    inputMode: "numeric",
    autoComplete: "off",
    value: text,
    onChange: ({ currentTarget }: ChangeEvent<HTMLInputElement>) => {
      const caret = currentTarget.selectionStart ?? currentTarget.value.length;
      digitsAfterCaret.current = digitCount(currentTarget.value.slice(caret));
      onChange(parseAmountInput(currentTarget.value) ?? value);
    },
  } as const;
}

export function AmountInput({ value, onChange, ...field }: FieldProps & { value: number; onChange: (value: number) => void }) {
  const amount = useAmountField(value, onChange, "Rp");
  return <Field {...field}>{(props) => <input {...props} {...amount} />}</Field>;
}

type HeroAmountProps = { label?: string; value: number; onChange: (value: number) => void; presets?: readonly { label: string; amount: number }[]; errorId?: string };

/** Nominal utama di bagian atas biru. Langsung aktif saat form dibuka. */
export function HeroAmountInput({ label = "Nominal", value, onChange, presets, errorId }: HeroAmountProps) {
  const id = useId();
  const amount = useAmountField(value, onChange, "");
  const { ref } = amount;
  useLayoutEffect(() => {
    const input = ref.current!;
    input.focus({ preventScroll: true });
    input.setSelectionRange(input.value.length, input.value.length);
  }, [ref]);
  const size = amount.value.length <= 9 ? hero.short : amount.value.length <= 11 ? hero.long : hero.longest;
  return (
    <>
      <label className={hero.label} htmlFor={id}>
        {label}
      </label>
      <div className={hero.line}>
        <span className={hero.currency} aria-hidden="true">
          Rp
        </span>
        <input {...amount} id={id} className={`${hero.input} ${size}`} aria-invalid={Boolean(errorId)} aria-describedby={errorId} />
      </div>
      {presets && (
        <div className={hero.presets}>
          {presets.map((preset) => (
            <button key={preset.amount} type="button" className={hero.preset} onClick={() => onChange(preset.amount)}>
              {preset.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export function SelectInput({ value, options, onChange, ...field }: FieldProps & { value: string; options: readonly string[]; onChange: (value: string) => void }) {
  return (
    <Field {...field}>
      {(props) => (
        <span className={styles.select}>
          <select {...props} value={value} onChange={({ currentTarget }) => onChange(currentTarget.value)}>
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <svg width="20" height="20" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      )}
    </Field>
  );
}

export function TextInput({ value, onChange, placeholder, maxLength, numeric = false, ...field }: FieldProps & { value: string; onChange: (value: string) => void; placeholder?: string; maxLength?: number; /** Keyboard angka di HP. */ numeric?: boolean }) {
  return (
    <Field {...field}>
      {(props) => <input {...props} type="text" inputMode={numeric ? "numeric" : undefined} autoComplete="off" placeholder={placeholder} maxLength={maxLength} value={value} onChange={({ currentTarget }) => onChange(currentTarget.value)} />}
    </Field>
  );
}

/** Nilainya YYYY-MM-DDTHH:MM, memakai pemilih bawaan HP. */
export function DateTimeInput({ value, max, onChange, ...field }: FieldProps & { value: string; max: string; onChange: (value: string) => void }) {
  return (
    <Field {...field}>
      {(props) => <input {...props} type="datetime-local" value={value} max={max} onChange={({ currentTarget }) => onChange(currentTarget.value)} />}
    </Field>
  );
}

export function DateInput({ value, min, max, onChange, ...field }: FieldProps & { value: string; min?: string; max?: string; onChange: (value: string) => void }) {
  return (
    <Field {...field}>
      {(props) => (
        <input {...props} type="date" value={value} min={min} max={max} onChange={({ currentTarget }) => onChange(currentTarget.value)} />
      )}
    </Field>
  );
}
