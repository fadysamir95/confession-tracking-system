"use client";

import { useEffect, useRef } from "react";
import { createMemberPanelAction } from "@/app/actions/member-actions";
import type { Dictionary } from "@/lib/dictionaries/en";
import type { Locale } from "@/lib/i18n";
import { CloseIcon } from "@/components/ui/icons";
import { MemberForm } from "@/components/members/member-form";

/**
 * The add-person form in the same side panel the details use, so adding someone
 * does not take the priest off the list they are working from.
 *
 * The form is mounted only while the panel is open, which resets it (fields,
 * errors, the action's state) every time without any reset code.
 */
export function AddMemberDrawer({
  open,
  onClose,
  onSaved,
  defaultIntervalDays,
  today,
  locale,
  dict,
}: {
  open: boolean;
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
            <h2 id="add-member-title">{dict.pages.addMemberTitle}</h2>
            <p className="drawer-header__sub">{dict.pages.addMemberBody}</p>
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
              mode="create"
              defaultIntervalDays={defaultIntervalDays}
              today={today}
              action={createMemberPanelAction}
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
