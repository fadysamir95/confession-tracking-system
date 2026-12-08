"use client";

import { useActionState, useState } from "react";
import { registerAction } from "@/app/actions/account-actions";
import { PRIEST_TITLES } from "@/lib/constants";
import type { ActionState } from "@/lib/action-state";
import { INITIAL_ACTION_STATE } from "@/lib/action-state";
import type { Dictionary } from "@/lib/dictionaries/en";
import { SubmitButton } from "@/components/ui/submit-button";

/**
 * Registration form for a priest arriving with an invitation code.
 *
 * There is no tenant selector, no parish picker and no organization code field
 * beyond the invitation itself. The code determines where the account lands, so
 * there is deliberately nothing on this form for a tampered client to redirect
 * towards another priest's data.
 */
export function RegisterForm({ dict }: { dict: Dictionary }) {
  // React empties an uncontrolled form once its action finishes, so a rejected
  // submission would wipe everything the priest typed. The values are kept here
  // and fed back as defaults; the password is deliberately left out, so it is
  // never held in component state and has to be typed again.
  const [kept, setKept] = useState<Record<string, string>>({});
  const [state, formAction] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const next: Record<string, string> = {};
      for (const [key, value] of formData.entries()) {
        if (key !== "password" && typeof value === "string") next[key] = value;
      }
      setKept(next);
      return registerAction(previous, formData);
    },
    INITIAL_ACTION_STATE,
  );
  const t = dict.auth.register;

  return (
    <form action={formAction} className="auth-form">
      {state.message ? (
        <div className="form-alert form-alert--error" role="alert">
          {state.message}
        </div>
      ) : null}

      <div className="field-group">
        <label htmlFor="inviteCode">{t.code}</label>
        <input
          id="inviteCode"
          name="inviteCode"
          type="text"
          autoComplete="off"
          spellCheck={false}
          maxLength={64}
          defaultValue={kept.inviteCode}
          required
          autoFocus
        />
      </div>

      <div className="field-group">
        <label htmlFor="title">{t.titleLabel}</label>
        <select id="title" name="title" defaultValue={kept.title ?? "FR"} required>
          {PRIEST_TITLES.map((option) => (
            <option key={option} value={option}>
              {dict.titles[option]}
            </option>
          ))}
        </select>
      </div>

      <div className="field-group">
        <label htmlFor="name">{t.name}</label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          defaultValue={kept.name}
          required
        />
      </div>

      <div className="field-group">
        <label htmlFor="birthDate">{t.birthDate}</label>
        <input
          id="birthDate"
          name="birthDate"
          type="date"
          autoComplete="bday"
          min="1900-01-01"
          defaultValue={kept.birthDate}
          dir="ltr"
          required
        />
      </div>

      <div className="field-group">
        <label htmlFor="email">{t.email}</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          defaultValue={kept.email}
          dir="ltr"
          required
        />
      </div>

      <div className="field-group">
        <label htmlFor="password">{t.password}</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          dir="ltr"
          required
        />
        <p className="field-hint">{t.passwordHint}</p>
      </div>

      <SubmitButton
        pendingLabel={t.pending}
        className="button button--primary button--full"
      >
        {t.submit}
      </SubmitButton>
    </form>
  );
}
