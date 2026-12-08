"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addBlockedDaysAction, removeBlockedDayAction } from "@/app/actions/settings-actions";
import { INITIAL_ACTION_STATE } from "@/lib/action-state";
import { formatDate, formatWeekday, type SupportedDateFormat } from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import type { Locale } from "@/lib/i18n";
import { SubmitButton } from "@/components/ui/submit-button";
import { CalendarIcon, TrashIcon } from "@/components/ui/icons";

export interface BlockedDayRow {
  id: string;
  date: string;
  reason: string;
}

/**
 * Days on which no confessions are taken, each with the reason. They are only
 * ever a warning: choosing an appointment that falls on one shows the reason and
 * lets the priest decide, because the day might be a rule or might be a habit.
 */
export function BlockedDaysSettings({
  days,
  dateFormat,
  locale,
  dict,
}: {
  days: BlockedDayRow[];
  dateFormat: SupportedDateFormat;
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.settings.blockedDays;
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(addBlockedDaysAction, INITIAL_ACTION_STATE);
  const [removing, startRemoving] = useTransition();

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  function remove(id: string) {
    if (!window.confirm(t.removeConfirm)) return;
    startRemoving(async () => {
      await removeBlockedDayAction({ id });
      router.refresh();
    });
  }

  return (
    <section className="surface-card settings-section" id="blocked-days">
      <div className="settings-section__header">
        <div>
          <h2>{t.section}</h2>
          <p>{t.sectionBody}</p>
        </div>
        <CalendarIcon />
      </div>
      <div className="settings-section__body blocked-days">
        <form ref={formRef} action={formAction} className="blocked-days__form">
          {state.message ? (
            <div
              className={`form-alert ${state.ok ? "form-alert--success" : "form-alert--error"}`}
              role="status"
            >
              {state.message}
            </div>
          ) : null}
          <div className="form-grid">
            <div className="field-group">
              <label htmlFor="blocked-from">{t.from}</label>
              <input id="blocked-from" name="date" type="date" required />
            </div>
            <div className="field-group">
              <label htmlFor="blocked-to">{t.to}</label>
              <input id="blocked-to" name="endDate" type="date" />
              <p className="field-hint">{t.toHint}</p>
            </div>
            <div className="field-group field-group--full">
              <label htmlFor="blocked-reason">{t.reason}</label>
              <input
                id="blocked-reason"
                name="reason"
                type="text"
                maxLength={200}
                placeholder={t.reasonPlaceholder}
                required
              />
            </div>
          </div>
          <div className="security-form__action">
            <SubmitButton pendingLabel={t.adding}>{t.add}</SubmitButton>
          </div>
        </form>

        <div className="blocked-days__list">
          <h3>{t.listTitle}</h3>
          {days.length ? (
            <ul>
              {days.map((day) => (
                <li key={day.id}>
                  <div>
                    <strong>
                      {formatDate(day.date, dateFormat, locale)} · {formatWeekday(day.date, locale)}
                    </strong>
                    <span>{day.reason}</span>
                  </div>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={t.remove}
                    title={t.remove}
                    disabled={removing}
                    onClick={() => remove(day.id)}
                  >
                    <TrashIcon />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="field-hint">{t.empty}</p>
          )}
        </div>
      </div>
    </section>
  );
}
