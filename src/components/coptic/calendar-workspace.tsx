"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ComponentProps,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { removeAppointmentAction } from "@/app/actions/appointment-actions";
import { AppointmentsPanel, type AppointmentRow } from "@/components/coptic/appointments-panel";
import { CloseIcon, EditIcon, TrashIcon } from "@/components/ui/icons";
import { appointmentSummary, appointmentTime, appointmentWho } from "@/lib/appointment-labels";
import type { Dictionary } from "@/lib/dictionaries/en";

/** Everything the day window shows, prepared on the server in the reader's language. */
export interface DayInfo {
  iso: string;
  heading: string;
  coptic: string;
  tags: Array<{ label: string; tone: "feast" | "fast" | "blocked" }>;
  appointments: AppointmentRow[];
}

interface Draft {
  id: number;
  date: string;
  edit: AppointmentRow | null;
}

interface WorkspaceValue {
  openDay: (iso: string) => void;
  draft: Draft | null;
}

const WorkspaceContext = createContext<WorkspaceValue>({ openDay: () => {}, draft: null });

const PANEL_ID = "appointments-panel";

/**
 * Holds the day that is open and the appointment being started, so a day in the
 * grid, the window that shows it and the form further down the page work together.
 */
export function CalendarWorkspace({
  days,
  dict,
  children,
}: {
  days: Record<string, DayInfo>;
  dict: Dictionary;
  children: ReactNode;
}) {
  const [openIso, setOpenIso] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  function startDraft(date: string, edit: AppointmentRow | null) {
    setOpenIso(null);
    setDraft((current) => ({ id: (current?.id ?? 0) + 1, date, edit }));
  }

  return (
    <WorkspaceContext.Provider value={{ openDay: setOpenIso, draft }}>
      {children}
      <DayDialog
        day={openIso ? (days[openIso] ?? null) : null}
        dict={dict}
        onClose={() => setOpenIso(null)}
        onAdd={(date) => startDraft(date, null)}
        onEdit={(row) => startDraft(row.date, row)}
      />
    </WorkspaceContext.Provider>
  );
}

/** A day of the grid: a button that opens the day's window. */
export function DayTrigger({
  iso,
  children,
  ...rest
}: { iso: string } & Omit<ComponentProps<"button">, "onClick" | "type">) {
  const { openDay } = useContext(WorkspaceContext);
  return (
    <button type="button" {...rest} onClick={() => openDay(iso)}>
      {children}
    </button>
  );
}

/** The appointments form, opened and filled in when a day asks for one. */
export function AppointmentsPanelHost(props: ComponentProps<typeof AppointmentsPanel>) {
  const { draft } = useContext(WorkspaceContext);

  useEffect(() => {
    if (draft) document.getElementById(PANEL_ID)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [draft]);

  return (
    <AppointmentsPanel
      key={draft?.id ?? "base"}
      {...props}
      panelId={PANEL_ID}
      defaultDate={draft?.date ?? props.defaultDate}
      initialOpen={Boolean(draft)}
      initialEdit={draft?.edit ?? null}
    />
  );
}

function DayDialog({
  day,
  dict,
  onClose,
  onAdd,
  onEdit,
}: {
  day: DayInfo | null;
  dict: Dictionary;
  onClose: () => void;
  onAdd: (date: string) => void;
  onEdit: (row: AppointmentRow) => void;
}) {
  const t = dict.appointments;
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [removing, startRemoving] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (day && !dialog.open) dialog.showModal();
    else if (!day && dialog.open) dialog.close();
  }, [day]);

  function remove(id: string) {
    if (!window.confirm(t.removeConfirm)) return;
    startRemoving(async () => {
      await removeAppointmentAction({ id });
      router.refresh();
    });
  }

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog day-dialog"
      aria-labelledby="day-dialog-title"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // A press on the dimmed area around the window closes it.
        if (event.target === dialogRef.current) onClose();
      }}
    >
      {day ? (
        <div className="confirm-dialog__body">
          <div className="dialog-header">
            <div>
              <h2 id="day-dialog-title">{day.heading}</h2>
              <p>{day.coptic}</p>
            </div>
            <button className="icon-button" type="button" onClick={onClose} aria-label={t.closeDay}>
              <CloseIcon />
            </button>
          </div>

          {day.tags.length ? (
            <ul className="day-dialog__tags">
              {day.tags.map((tag) => (
                <li key={tag.label} className={`coptic-tag coptic-tag--${tag.tone}`}>
                  {tag.label}
                </li>
              ))}
            </ul>
          ) : null}

          <h3 className="day-dialog__title">{t.dayAppointments}</h3>
          {day.appointments.length ? (
            <ul className="day-dialog__list">
              {day.appointments.map((item) => (
                <li key={item.id}>
                  <div>
                    <strong>{appointmentSummary(item, dict)}</strong>
                    {appointmentWho(item) ? <span>{appointmentWho(item)}</span> : null}
                    {item.time ? <small>{appointmentTime(item.time, dict)}</small> : null}
                  </div>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={t.edit}
                    title={t.edit}
                    onClick={() => onEdit(item)}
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
              ))}
            </ul>
          ) : (
            <p className="day-dialog__empty">{t.dayEmpty}</p>
          )}

          <div className="dialog-actions">
            <button type="button" className="button button--primary" onClick={() => onAdd(day.iso)}>
              {t.addOnDay}
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
