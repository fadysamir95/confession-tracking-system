"use client";

import { useEffect, useRef } from "react";
import {
  createMemberPanelAction,
  updateMemberPanelAction,
} from "@/app/actions/member-actions";
import type { Dictionary } from "@/lib/dictionaries/en";
import { fill, type Locale } from "@/lib/i18n";
import { CloseIcon } from "@/components/ui/icons";
import {
  MemberForm,
  type EditableMember,
} from "@/components/members/member-form";

/**
 * The add-person / edit-person form in the same side panel the details use, so
 * neither takes the priest off the list they are working from. Pass `member` to
 * edit that person; leave it out to add a new one.
 *
 * The form is mounted only while the panel is open, which resets it (fields,
 * errors, the action's state) every time without any reset code.
 */
export function AddMemberDrawer({
  open,
  member,
  onClose,
  onSaved,
  defaultIntervalDays,
  today,
  locale,
  dict,
}: {
  open: boolean;
  member?: EditableMember;
  onClose: () => void;
  onSaved: () => void;
  defaultIntervalDays: number;
  today: string;
  locale: Locale;
  dict: Dictionary;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="drawer-dialog"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      aria-labelledby="add-member-title"
    >
      <div className="drawer-dialog__inner">
        <header className="drawer-header">
          <div>
            <h2 id="add-member-title">
              {member
                ? fill(dict.pages.editMemberTitleWithName, {
                    name: member.name,
                  })
                : dict.pages.addMemberTitle}
            </h2>
            <p className="drawer-header__sub">
              {member ? dict.pages.editMemberBody : dict.pages.addMemberBody}
            </p>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label={dict.members.drawer.close}
          >
            <CloseIcon />
          </button>
        </header>
        <div className="drawer-body">
          {open ? (
            <MemberForm
              key={member?.id ?? "new"}
              mode={member ? "edit" : "create"}
              member={member}
              defaultIntervalDays={defaultIntervalDays}
              today={today}
              action={
                member ? updateMemberPanelAction : createMemberPanelAction
              }
              onCancel={onClose}
              onSaved={onSaved}
              locale={locale}
              dict={dict}
            />
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
