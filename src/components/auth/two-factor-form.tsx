"use client";

import { useActionState } from "react";
import { verifyLoginAction } from "@/app/actions/two-factor-actions";
import { INITIAL_ACTION_STATE } from "@/lib/action-state";
import type { Dictionary } from "@/lib/dictionaries/en";
import { SubmitButton } from "@/components/ui/submit-button";

export function TwoFactorForm({ dict }: { dict: Dictionary }) {
  const [state, formAction] = useActionState(verifyLoginAction, INITIAL_ACTION_STATE);
  const t = dict.auth.twoFactor;

  return (
    <form action={formAction} className="auth-form">
      {state.message ? (
        <div className="form-alert form-alert--error" role="alert">
          {state.message}
        </div>
      ) : null}
      <div className="field-group">
        <label htmlFor="code">{t.code}</label>
        <input
          id="code"
          name="code"
          type="text"
          inputMode="text"
          autoComplete="one-time-code"
          dir="ltr"
          maxLength={20}
          required
          autoFocus
        />
      </div>
      <SubmitButton pendingLabel={t.pending} className="button button--primary button--full">
        {t.submit}
      </SubmitButton>
    </form>
  );
}
