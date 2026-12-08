"use client";

import { useActionState, useState, useTransition } from "react";
import {
  beginTwoFactorAction,
  confirmTwoFactorAction,
  disableTwoFactorAction,
  type TwoFactorState,
} from "@/app/actions/two-factor-actions";
import { INITIAL_ACTION_STATE } from "@/lib/action-state";
import type { Dictionary } from "@/lib/dictionaries/en";
import { QrCode } from "@/components/settings/qr-code";
import { SubmitButton } from "@/components/ui/submit-button";

/**
 * Optional two-step verification, in three states: off (offer it), setting up
 * (show the key and ask for a code), on (offer to turn it off). The recovery
 * codes appear once, straight after the code is confirmed, and only here.
 */
export function TwoFactorSettings({
  enabled,
  available,
  dict,
}: {
  enabled: boolean;
  available: boolean;
  dict: Dictionary;
}) {
  const t = dict.security.twoFactor;
  const [setup, setSetup] = useState<TwoFactorState | null>(null);
  const [starting, startSetup] = useTransition();
  const [confirmState, confirmAction] = useActionState<TwoFactorState, FormData>(
    confirmTwoFactorAction,
    INITIAL_ACTION_STATE,
  );
  const [disableState, disableAction] = useActionState(
    disableTwoFactorAction,
    INITIAL_ACTION_STATE,
  );
  const [codesSaved, setCodesSaved] = useState(false);

  const recoveryCodes = confirmState.ok ? confirmState.recoveryCodes : undefined;

  return (
    <div className="two-factor">
      <h3>
        {t.title}{" "}
        <span className={`count-pill${enabled || recoveryCodes ? " two-factor__on" : ""}`}>
          {enabled || recoveryCodes ? t.statusOn : t.statusOff}
        </span>
      </h3>
      <p className="security-description">{t.body}</p>

      {recoveryCodes && !codesSaved ? (
        <div className="form-alert form-alert--success" role="status">
          <strong>{t.recoveryTitle}</strong>
          <p>{t.recoveryBody}</p>
          <ul className="two-factor__codes" dir="ltr">
            {recoveryCodes.map((code) => (
              <li key={code}>
                <code>{code}</code>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="button button--secondary button--small"
            onClick={() => setCodesSaved(true)}
          >
            {t.recoveryDone}
          </button>
        </div>
      ) : null}

      {!enabled && !recoveryCodes ? (
        !available ? (
          <p className="field-hint">{t.unavailable}</p>
        ) : setup?.secret ? (
          <form action={confirmAction} className="security-form">
            {confirmState.message && !confirmState.ok ? (
              <div className="form-alert form-alert--error" role="alert">
                {confirmState.message}
              </div>
            ) : null}
            <p>{t.step1}</p>
            {setup.uri ? <QrCode value={setup.uri} label={t.qrLabel} /> : null}
            <p dir="ltr">
              <code className="two-factor__secret">{setup.secret}</code>
            </p>
            {setup.uri ? (
              <p>
                <a href={setup.uri}>{t.openLink}</a>
              </p>
            ) : null}
            <p>{t.step2}</p>
            <div className="field-group">
              <label htmlFor="totp-confirm">{t.codeLabel}</label>
              <input
                id="totp-confirm"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                dir="ltr"
                maxLength={10}
                required
                autoFocus
              />
            </div>
            <div className="security-form__action">
              <SubmitButton pendingLabel={t.confirming}>{t.confirm}</SubmitButton>
            </div>
          </form>
        ) : (
          <div className="security-form__action">
            {setup && !setup.ok ? (
              <div className="form-alert form-alert--error" role="alert">
                {setup.message}
              </div>
            ) : null}
            <button
              type="button"
              className="button button--primary"
              disabled={starting}
              onClick={() =>
                startSetup(async () => {
                  setSetup(await beginTwoFactorAction());
                })
              }
            >
              {starting ? t.starting : t.enable}
            </button>
          </div>
        )
      ) : null}

      {enabled ? (
        <form action={disableAction} className="security-form">
          <h4>{t.disableTitle}</h4>
          <p className="security-description">{t.disableBody}</p>
          {disableState.message ? (
            <div
              className={`form-alert ${disableState.ok ? "form-alert--success" : "form-alert--error"}`}
              role="status"
            >
              {disableState.message}
            </div>
          ) : null}
          <div className="form-grid">
            <div className="field-group">
              <label htmlFor="totp-disable-password">{t.password}</label>
              <input
                id="totp-disable-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="totp-disable-code">{t.codeLabel}</label>
              <input
                id="totp-disable-code"
                name="code"
                type="text"
                autoComplete="one-time-code"
                dir="ltr"
                maxLength={20}
                required
              />
            </div>
          </div>
          <div className="security-form__action">
            <SubmitButton
              className="button button--danger"
              pendingLabel={t.disabling}
            >
              {t.disable}
            </SubmitButton>
          </div>
        </form>
      ) : null}
    </div>
  );
}
