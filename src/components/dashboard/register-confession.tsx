"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createMemberInlineAction } from "@/app/actions/member-actions";
import { formatDate, type SupportedDateFormat } from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import { fill, type Locale } from "@/lib/i18n";
import { searchMembers } from "@/lib/member-filters";
import type { DashboardMember } from "@/lib/member-view-types";
import { getInitials } from "@/lib/utils";
import {
  CheckIcon,
  CloseIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/ui/icons";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  RecordConfessionDialog,
  type RecordTarget,
} from "@/components/members/record-confession-dialog";
import { useDashboardFeedback } from "@/components/dashboard/dashboard-feedback";

/** How many people the window lists at once. More than this is a reason to type more. */
const RESULT_LIMIT = 8;

/**
 * The page's main action: record that somebody came to confession.
 *
 * It is a button and a window, in that order of importance. The window does one
 * job in as few steps as it can: find the person (by name or number, with the
 * people most likely to need recording listed before anything is typed), choose
 * them, and confirm the date in the existing record dialog — which already
 * validates, reports success, and offers the undo. If the person is not on the
 * list yet, they can be added here and recorded straight away, without leaving.
 *
 * Nothing about *how* a confession is recorded lives in this file. It only
 * decides who is being recorded; the dialog and the server action it calls are
 * the same ones every other screen uses.
 */
export function RegisterConfession({
  members,
  today,
  dateFormat,
  locale,
  dict,
}: {
  members: DashboardMember[];
  today: string;
  dateFormat: SupportedDateFormat;
  locale: Locale;
  dict: Dictionary;
}) {
  const showMessage = useDashboardFeedback();
  const router = useRouter();
  const pickerRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  // The highlighted result: arrows move it, Enter chooses it, hovering sets it.
  const [active, setActive] = useState(0);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [error, setError] = useState("");
  const [creating, startCreating] = useTransition();
  const [target, setTarget] = useState<RecordTarget | null>(null);
  const r = dict.dashboard.register;

  const results = useMemo(() => {
    const needle = query.trim();
    if (!needle) {
      // Before anything is typed, the people most likely to be the one in front
      // of the priest: the longest-overdue first, then the rest by last visit.
      return [...members]
        .sort(
          (a, b) =>
            b.daysOverdue - a.daysOverdue ||
            (a.lastConfessionDate ?? "").localeCompare(
              b.lastConfessionDate ?? "",
            ),
        )
        .slice(0, RESULT_LIMIT);
    }
    return searchMembers(members, needle, locale).slice(0, RESULT_LIMIT);
  }, [members, query, locale]);

  useEffect(() => {
    if (open && !adding) searchRef.current?.focus();
  }, [open, adding]);

  function openPicker() {
    setQuery("");
    setActive(0);
    setAdding(false);
    setError("");
    setOpen(true);
    pickerRef.current?.showModal();
  }

  function closePicker() {
    pickerRef.current?.close();
  }

  function choose(member: DashboardMember) {
    closePicker();
    setTarget({
      id: member.id,
      name: member.name,
      lastConfessionDate: member.lastConfessionDate,
      nextDueDate: member.nextDueDate,
      today,
      dateFormat,
      intervalDays: member.effectiveIntervalDays,
    });
  }

  function startAdding() {
    // Carry over what was typed: if it looks like a number it is the phone,
    // otherwise it is the name, which is what the priest was about to enter.
    const typed = query.trim();
    const looksLikePhone = /^[\d\s+\-٠-٩۰-۹]+$/.test(typed);
    setNewName(looksLikePhone ? "" : typed);
    setNewPhone(looksLikePhone ? typed : "");
    setError("");
    setAdding(true);
  }

  function addPerson(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    startCreating(async () => {
      const result = await createMemberInlineAction({
        name: newName,
        phone: newPhone.trim() || undefined,
      });
      if (!result.ok || !result.memberId) {
        setError(result.message);
        return;
      }
      closePicker();
      router.refresh();
      setTarget({
        id: result.memberId,
        name: newName.trim(),
        lastConfessionDate: null,
        nextDueDate: null,
        today,
        dateFormat,
      });
    });
  }

  return (
    <>
      <button
        type="button"
        className="button button--primary register-primary"
        onClick={openPicker}
      >
        <CheckIcon /> {r.button}
      </button>

      <dialog
        ref={pickerRef}
        className="member-picker-dialog"
        onClose={() => setOpen(false)}
        onCancel={(event) => {
          event.preventDefault();
          closePicker();
        }}
        aria-labelledby="register-title"
      >
        <div className="member-picker__header">
          <div>
            <h2 id="register-title">{r.title}</h2>
            <p>{r.body}</p>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={closePicker}
            aria-label={r.close}
          >
            <CloseIcon />
          </button>
        </div>

        {adding ? (
          <form className="register-add" onSubmit={addPerson}>
            <h3>{r.addNew}</h3>
            {error ? (
              <div className="form-alert form-alert--error" role="alert">
                {error}
              </div>
            ) : null}
            <div className="field-group">
              <label htmlFor="register-name">{r.newName}</label>
              <input
                id="register-name"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                maxLength={120}
                required
                autoFocus
              />
            </div>
            <div className="field-group">
              <label htmlFor="register-phone">{r.newPhone}</label>
              <input
                id="register-phone"
                type="tel"
                inputMode="tel"
                dir="ltr"
                value={newPhone}
                onChange={(event) => setNewPhone(event.target.value)}
                maxLength={30}
              />
            </div>
            <div className="register-add__actions">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => setAdding(false)}
              >
                {r.back}
              </button>
              <button
                type="submit"
                className="button button--primary"
                disabled={creating}
              >
                {creating ? r.creating : r.create}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="member-picker__search">
              <SearchIcon />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    event.preventDefault();
                    const step = event.key === "ArrowDown" ? 1 : -1;
                    setActive((i) =>
                      Math.min(Math.max(i + step, 0), results.length - 1),
                    );
                  }
                  // Enter takes the highlighted person (the first, until moved):
                  // type, press Enter, confirm.
                  if (event.key === "Enter" && results[active]) {
                    event.preventDefault();
                    choose(results[active]);
                  }
                }}
                placeholder={r.placeholder}
                aria-label={r.placeholder}
              />
            </div>
            <p className="member-picker__label">
              {query.trim() ? r.results : r.suggestions}
            </p>
            <div className="member-picker__results">
              {results.length ? (
                results.map((member, index) => (
                  <button
                    key={member.id}
                    type="button"
                    className={index === active ? "is-active" : ""}
                    onClick={() => choose(member)}
                    onMouseEnter={() => setActive(index)}
                    ref={(node) => {
                      if (node && index === active)
                        node.scrollIntoView({ block: "nearest" });
                    }}
                  >
                    <span className="avatar" aria-hidden="true">
                      {getInitials(member.name)}
                    </span>
                    <span className="member-picker__person">
                      <strong>{member.name}</strong>
                      <span className="member-picker__meta">
                        <span dir="ltr">
                          {member.phone ?? dict.members.noPhone}
                        </span>
                        <span>
                          {member.lastConfessionDate
                            ? fill(r.last, {
                                date: formatDate(
                                  member.lastConfessionDate,
                                  dateFormat,
                                  locale,
                                ),
                              })
                            : r.noRecord}
                        </span>
                      </span>
                    </span>
                    <StatusBadge status={member.status} dict={dict} />
                  </button>
                ))
              ) : (
                <p className="member-picker__empty">{r.empty}</p>
              )}
            </div>
            <div className="register-add-prompt">
              <span>{r.addTitle}</span>
              <button
                type="button"
                className="button button--secondary button--small"
                onClick={startAdding}
              >
                <PlusIcon /> {r.addNew}
              </button>
            </div>
          </>
        )}
      </dialog>

      <RecordConfessionDialog
        target={target}
        onClose={() => setTarget(null)}
        onRecorded={showMessage}
        locale={locale}
        dict={dict}
      />
    </>
  );
}
