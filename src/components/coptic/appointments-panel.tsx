"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addAppointmentAction, removeAppointmentAction } from "@/app/actions/appointment-actions";
import { INITIAL_ACTION_STATE } from "@/lib/action-state";
import { APPOINTMENT_KINDS, type AppointmentKind } from "@/lib/appointments";
import { appointmentKindLabel } from "@/lib/appointment-labels";
import { formatDate, formatWeekday, type SupportedDateFormat } from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import type { Locale } from "@/lib/i18n";
import { SubmitButton } from "@/components/ui/submit-button";
import { TrashIcon } from "@/components/ui/icons";

export interface AppointmentRow {
  id: string;
  kind: AppointmentKind;
  date: string;
  time: string | null;
  name: string;
  notes: string | null;
}

/** The priest's diary for the month on show: a short form to add to it, and the list. */
export function AppointmentsPanel({
  appointments,
  defaultDate,
  dateFormat,
  locale,
  dict,
}: {
  appointments: AppointmentRow[];
  defaultDate: string;
  dateFormat: SupportedDateFormat;
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.appointments;
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(addAppointmentAction, INITIAL_ACTION_STATE);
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
      await removeAppointmentAction({ id });
      router.refresh();
    });
  }

  return (
    <section className="coptic-list appointments">
      <div className="appointments__head">
        <div>
          <h2>{t.title}</h2>
          <p>{t.body}</p>
        </div>
        <button
          type="button"
          className="button button--secondary"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? t.hideForm : t.showForm}
        </button>
      </div>

      {open ? (
        <form ref={formRef} action={formAction} className="appointments__form">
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
              <label htmlFor="appointment-kind">{t.kind}</label>
              <select id="appointment-kind" name="kind" defaultValue="BAPTISM">
                {APPOINTMENT_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {appointmentKindLabel(kind, dict)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="appointment-date">{t.date}</label>
              <input id="appointment-date" name="date" type="date" defaultValue={defaultDate} required />
            </div>
            <div className="field-group">
              <label htmlFor="appointment-time">{t.time}</label>
              <input id="appointment-time" name="time" type="time" />
            </div>
            <div className="field-group">
              <label htmlFor="appointment-name">{t.name}</label>
              <input
                id="appointment-name"
                name="name"
                type="text"
                maxLength={120}
                placeholder={t.namePlaceholder}
                required
              />
            </div>
            <div className="field-group field-group--full">
              <label htmlFor="appointment-notes">{t.notes}</label>
              <input id="appointment-notes" name="notes" type="text" maxLength={300} />
            </div>
          </div>
          <div className="security-form__action">
            <SubmitButton pendingLabel={t.adding}>{t.add}</SubmitButton>
          </div>
        </form>
      ) : null}

      {appointments.length ? (
        <ul>
          {appointments.map((item) => (
            <li key={item.id}>
              <span className="coptic-list__date">
                {formatWeekday(item.date, locale)} · {formatDate(item.date, dateFormat, locale)}
                {item.time ? ` · ${item.time}` : ""}
              </span>
              <span className="coptic-list__tags">
                <span className={`coptic-tag coptic-tag--${item.kind === "BAPTISM" ? "baptism" : "visit"}`}>
                  {appointmentKindLabel(item.kind, dict)}
                </span>
                <strong>{item.name}</strong>
                {item.notes ? <span className="appointments__notes">{item.notes}</span> : null}
              </span>
              <button
                type="button"
                className="icon-button appointments__remove"
                aria-label={t.remove}
                title={t.remove}
                disabled={removing}
                onClick={() => remove(item.id)}
              >
                <TrashIcon />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="coptic-list__empty">{t.empty}</p>
      )}
    </section>
  );
}
