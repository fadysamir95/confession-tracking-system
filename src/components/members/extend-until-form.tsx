"use client";

import { useState, useTransition } from "react";
import { extendMemberUntilAction } from "@/app/actions/member-actions";
import type { Dictionary } from "@/lib/dictionaries/en";

/**
 * "Extend until this day": a date field and a button, shown in place of the
 * preset lengths inside either extension menu.
 *
 * The server owns the rules (after today, within a year, never shortening); this
 * only collects the day and shows whatever the server answers — a confirmation or
 * the reason it refused — so the two menus cannot disagree about them.
 */
export function ExtendUntilForm({
  memberId,
  onDone,
  onCancel,
  dict,
}: {
  memberId: string;
  /** Called with the server's message, success or refusal alike. */
  onDone: (message: string, ok: boolean) => void;
  onCancel: () => void;
  dict: Dictionary;
}) {
  const m = dict.members;
  const [date, setDate] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!date) return;
    startTransition(async () => {
      const result = await extendMemberUntilAction({ memberId, date });
      onDone(result.message, result.ok);
    });
  }

  return (
    <form className="extend-until" onSubmit={submit}>
      <label htmlFor={`extend-${memberId}`}>{m.extendDateLabel}</label>
      <input
        id={`extend-${memberId}`}
        type="date"
        value={date}
        onChange={(event) => setDate(event.target.value)}
        required
        autoFocus
      />
      <div className="extend-until__actions">
        <button
          type="submit"
          className="button button--small button--primary"
          disabled={pending || !date}
        >
          {m.extendApply}
        </button>
        <button
          type="button"
          className="button button--small button--secondary"
          onClick={onCancel}
          disabled={pending}
        >
          {dict.common.cancel}
        </button>
      </div>
    </form>
  );
}
