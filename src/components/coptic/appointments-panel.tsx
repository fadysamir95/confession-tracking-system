"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addAppointmentAction,
  removeAppointmentAction,
  updateAppointmentAction,
} from "@/app/actions/appointment-actions";
import { INITIAL_ACTION_STATE, type ActionState } from "@/lib/action-state";
import { APPOINTMENT_KINDS, type AppointmentKind } from "@/lib/appointments";
import {
  appointmentKindLabel,
  appointmentSummary,
  appointmentTime,
  appointmentWho,
} from "@/lib/appointment-labels";
import { toCopticDate } from "@/lib/coptic";
import { formatDate, formatWeekday, type SupportedDateFormat } from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import { fill, type Locale } from "@/lib/i18n";
import { buildWhatsAppDiaryUrl } from "@/lib/whatsapp";
import { SubmitButton } from "@/components/ui/submit-button";
import { EditIcon, TrashIcon } from "@/components/ui/icons";

export interface AppointmentRow {
  id: string;
  kind: AppointmentKind;
  date: string;
  endDate: string | null;
  time: string | null;
  name: string;
  blocksConfessions: boolean;
  blockFrom: string | null;
  blockTo: string | null;
  notes: string | null;
  memberId: string | null;
  memberName: string | null;
  memberPhone: string | null;
}

type Scope = "all" | "part";

/** What the person has changed in the form on show, kept apart from what was saved. */
interface Choice {
  formKey: string;
  kind: AppointmentKind;
  blocks: boolean;
  scope: Scope;
  who: string;
}

/** The priest's diary for the month on show: a short form to add to it, and the list. */
export function AppointmentsPanel({
  appointments,
  members,
  countryCode,
  panelId,
  initialOpen = false,
  initialEdit = null,
  defaultDate,
  dateFormat,
  locale,
  dict,
}: {
  appointments: AppointmentRow[];
  members: Array<{ id: string; name: string }>;
  countryCode: string;
  panelId?: string;
  /** Open with the form showing, and with this appointment in it when there is one. */
  initialOpen?: boolean;
  initialEdit?: AppointmentRow | null;
  defaultDate: string;
  dateFormat: SupportedDateFormat;
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.appointments;
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(initialOpen);
  const [choice, setChoice] = useState<Choice | null>(null);
  // One form serves both: it carries the id of the appointment being edited, if any.
  const [state, formAction] = useActionState(
    (previous: ActionState, formData: FormData) =>
      formData.get("id")
        ? updateAppointmentAction(previous, formData)
        : addAppointmentAction(previous, formData),
    INITIAL_ACTION_STATE,
  );
  // Editing ends when a save succeeds, which is told by the action state moving on
  // from the one it was started against; a failed save keeps the form open.
  const [edit, setEdit] = useState<{ row: AppointmentRow; since: ActionState } | null>(
    initialEdit ? { row: initialEdit, since: INITIAL_ACTION_STATE } : null,
  );
  const editing = edit && !(state.ok && state !== edit.since) ? edit.row : null;
  const [removing, startRemoving] = useTransition();

  const formKey = editing?.id ?? "new";
  const shown = choice && choice.formKey === formKey ? choice : null;
  const kind: AppointmentKind = shown?.kind ?? editing?.kind ?? "MEETING";
  const blocks = shown?.blocks ?? editing?.blocksConfessions ?? false;
  const scope: Scope = shown?.scope ?? (editing?.blockFrom ? "part" : "all");
  const who = shown?.who ?? (editing ? appointmentWho(editing) : "");
  // A name that is exactly one from the list links the person; anything else is a note.
  const linked = members.find((member) => member.name === who.trim());
  const choose = (patch: Partial<Omit<Choice, "formKey">>) =>
    setChoice({ formKey, kind, blocks, scope, who, ...patch });

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  function startEdit(item: AppointmentRow) {
    setEdit({ row: item, since: state });
    setChoice(null);
    setOpen(true);
  }

  function remove(id: string) {
    if (!window.confirm(t.removeConfirm)) return;
    startRemoving(async () => {
      await removeAppointmentAction({ id });
      router.refresh();
    });
  }

  const shownDate = (value: string) => formatDate(value, dateFormat, locale);
  const reminderUrl = (item: AppointmentRow) =>
    item.memberId && item.memberName
      ? buildWhatsAppDiaryUrl(
          { name: item.memberName, phone: item.memberPhone },
          item,
          {
            countryCode,
            dateFormat,
            locale,
            dict,
            kindLabel: appointmentSummary(item, dict),
            timeLabel: item.time ? appointmentTime(item.time, dict) : null,
          },
        )
      : null;

  return (
    <section className="coptic-list appointments" id={panelId}>
      <div className="appointments__head">
        <div>
          <h2>{t.title}</h2>
          <p>{t.body}</p>
        </div>
        <button
          type="button"
          className="button button--secondary"
          aria-expanded={open}
          onClick={() => {
            setEdit(null);
            setChoice(null);
            setOpen((value) => !value);
          }}
        >
          {open ? t.hideForm : t.showForm}
        </button>
      </div>

      {open ? (
        <form
          key={formKey}
          ref={formRef}
          onReset={() => setChoice(null)}
          action={formAction}
          className="appointments__form"
        >
          {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
          {editing ? <h3>{t.editing}</h3> : null}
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
              <select
                id="appointment-kind"
                name="kind"
                value={kind}
                onChange={(event) => choose({ kind: event.target.value as AppointmentKind })}
              >
                {APPOINTMENT_KINDS.map((value) => (
                  <option key={value} value={value}>
                    {appointmentKindLabel(value, dict)}
                  </option>
                ))}
              </select>
            </div>
            {kind === "OTHER" ? (
              <div className="field-group">
                <label htmlFor="appointment-other">{t.otherType}</label>
                <input
                  id="appointment-other"
                  name="name"
                  type="text"
                  maxLength={120}
                  defaultValue={editing?.name ?? ""}
                  placeholder={t.otherTypePlaceholder}
                  required
                  autoFocus
                />
              </div>
            ) : null}
            <div className="field-group">
              <label htmlFor="appointment-date">{t.date}</label>
              <input
                id="appointment-date"
                name="date"
                type="date"
                defaultValue={editing?.date ?? defaultDate}
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="appointment-end">{t.endDate}</label>
              <input
                id="appointment-end"
                name="endDate"
                type="date"
                defaultValue={editing?.endDate ?? ""}
              />
            </div>
            <div className="field-group">
              <label htmlFor="appointment-time">{t.time}</label>
              <input id="appointment-time" name="time" type="time" defaultValue={editing?.time ?? ""} />
            </div>
            <div className="field-group field-group--full">
              <label htmlFor="appointment-who">{t.who}</label>
              <input
                id="appointment-who"
                name="notes"
                type="text"
                list="appointment-who-list"
                maxLength={120}
                autoComplete="off"
                value={who}
                placeholder={t.whoPlaceholder}
                onChange={(event) => choose({ who: event.target.value })}
              />
              <datalist id="appointment-who-list">
                {members.map((member) => (
                  <option key={member.id} value={member.name} />
                ))}
              </datalist>
              <input type="hidden" name="memberId" value={linked?.id ?? ""} />
            </div>
            <div className="field-group field-group--full">
              <label className="checkbox-row" htmlFor="appointment-blocks">
                <input
                  id="appointment-blocks"
                  name="blocksConfessions"
                  type="checkbox"
                  checked={blocks}
                  onChange={(event) => choose({ blocks: event.target.checked })}
                />
                <span>{t.blocks}</span>
              </label>
            </div>
            {blocks ? (
              <div className="field-group field-group--full appointments__scope">
                <div className="appointments__scope-options">
                  <label className="checkbox-row">
                    <input
                      type="radio"
                      name="blockScope"
                      value="all"
                      checked={scope === "all"}
                      onChange={() => choose({ scope: "all" })}
                    />
                    <span>{t.blockAll}</span>
                  </label>
                  <label className="checkbox-row">
                    <input
                      type="radio"
                      name="blockScope"
                      value="part"
                      checked={scope === "part"}
                      onChange={() => choose({ scope: "part" })}
                    />
                    <span>{t.blockPart}</span>
                  </label>
                </div>
                {scope === "part" ? (
                  <div className="appointments__scope-dates">
                    <div className="field-group">
                      <label htmlFor="appointment-block-from">{t.blockFrom}</label>
                      <input
                        id="appointment-block-from"
                        name="blockFrom"
                        type="date"
                        defaultValue={editing?.blockFrom ?? ""}
                        required
                      />
                    </div>
                    <div className="field-group">
                      <label htmlFor="appointment-block-to">{t.blockTo}</label>
                      <input
                        id="appointment-block-to"
                        name="blockTo"
                        type="date"
                        defaultValue={editing?.blockTo ?? ""}
                        required
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="security-form__action">
            <SubmitButton pendingLabel={t.adding}>{editing ? t.save : t.add}</SubmitButton>
            {editing ? (
              <button type="button" className="button button--secondary" onClick={() => setEdit(null)}>
                {t.cancel}
              </button>
            ) : null}
          </div>
        </form>
      ) : null}

      {appointments.length ? (
        <ul>
          {appointments.map((item) => {
            const coptic = toCopticDate(item.date);
            return (
              <li key={item.id}>
                <span className="coptic-list__date">
                  {formatWeekday(item.date, locale)} · {shownDate(item.date)}
                  {item.endDate ? ` ${fill(t.rangeTo, { date: shownDate(item.endDate) })}` : ""}
                  {item.time ? ` · ${appointmentTime(item.time, dict)}` : ""}
                  <small className="coptic-list__coptic-inline">
                    {fill(dict.copticCalendar.copticDay, {
                      day: coptic.day,
                      month: dict.coptic.months[coptic.month - 1],
                    })}
                  </small>
                </span>
                <span className="coptic-list__tags">
                  <span className={`coptic-tag coptic-tag--${item.kind === "BAPTISM" ? "baptism" : "visit"}`}>
                    {appointmentSummary(item, dict)}
                  </span>
                  {item.memberId && item.memberName ? (
                    <Link className="appointments__who" href={`/members/${item.memberId}/edit`}>
                      {item.memberName}
                    </Link>
                  ) : appointmentWho(item) ? (
                    <strong className="appointments__who">{appointmentWho(item)}</strong>
                  ) : null}
                  {item.blocksConfessions ? (
                    <span className="coptic-tag coptic-tag--blocked">
                      {item.blockFrom && item.blockTo
                        ? fill(t.blocksRange, {
                            from: shownDate(item.blockFrom),
                            to: shownDate(item.blockTo),
                          })
                        : t.blocks}
                    </span>
                  ) : null}
                </span>
                {reminderUrl(item) ? (
                  <a
                    className="button button--secondary appointments__remind"
                    href={reminderUrl(item)!}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t.sendReminder}
                  </a>
                ) : null}
                <button
                  type="button"
                  className="icon-button appointments__remove"
                  aria-label={t.edit}
                  title={t.edit}
                  onClick={() => startEdit(item)}
                >
                  <EditIcon />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={t.remove}
                  title={t.remove}
                  disabled={removing}
                  onClick={() => remove(item.id)}
                >
                  <TrashIcon />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="coptic-list__empty">{t.empty}</p>
      )}
    </section>
  );
}
