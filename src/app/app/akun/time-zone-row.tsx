"use client";

import { useState } from "react";
import { Chevron, RowText, rowClass } from "@/components/list-row";
import { ErrorNotice } from "@/components/notice";
import { failureMessages, useAction } from "@/components/use-action";
import { timeZones, type TimeZone } from "@/domain/time-zone";
import styles from "./page.module.css";

/** Memakai pemilih bawaan HP: select transparan menutupi seluruh baris. */
export function TimeZoneRow({ userId, current }: { userId: string; current: TimeZone }) {
  const { run, pending, failure } = useAction(userId, "/api/profile/time-zone");
  const [value, setValue] = useState(current);

  async function change(next: TimeZone) {
    setValue(next);
    if (!(await run({ timeZone: next }))) setValue(value);
  }

  return (
    <>
      <label className={`${rowClass} ${styles.selectRow}`}>
        <RowText title="Zona waktu" />
        <span className={styles.value} aria-hidden="true">
          {timeZones.find(({ id }) => id === value)?.city}
        </span>
        <Chevron />
        <select className={styles.select} value={value} disabled={pending} onChange={({ target }) => change(target.value as TimeZone)}>
          {timeZones.map(({ id, city, code }) => (
            <option key={id} value={id}>
              {city} ({code})
            </option>
          ))}
        </select>
      </label>
      {failure && <ErrorNotice>{failureMessages[failure]}</ErrorNotice>}
    </>
  );
}
