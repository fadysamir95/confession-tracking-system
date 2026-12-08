"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import {
  extendMemberAction,
  undoExtensionAction,
} from "@/app/actions/member-actions";
import { MoreIcon } from "@/components/ui/icons";
import { ExtendUntilForm } from "@/components/members/extend-until-form";
import { EXTENSION_PRESETS } from "@/lib/constants";
import { formatDate, type SupportedDateFormat } from "@/lib/dates";
import type { Dictionary } from "@/lib/dictionaries/en";
import { fill, formatPlural, type Locale } from "@/lib/i18n";
import type { FollowUpTarget } from "@/components/members/follow-up-actions";

/**
 * Everything a priest can do to a member *other than* recording a confession,
 * behind one button.
 *
 * A row used to carry up to five small icons, and the one that mattered looked
 * like the rest. Now the row has the primary action and this menu, and every
 * former icon is still here, with a written label instead of a glyph to decode.
 *
 * The rules about who is offered what are not decided here: the reminder link
 * arrives already withheld from anyone inside their limit (see
 * `shouldOfferReminder`), and this only renders what it is given.
 *
 * The panel is `position: fixed`, placed from the button's rectangle, because a
 * roster table scrolls sideways on a narrow screen and an absolutely positioned
 * menu inside it would be clipped by the scroll container.
 */
export function MemberActionsMenu({
  member,
  onOpenDetails,
  onMessage,
  dateFormat,
  locale,
  dict,
}: {
  member: FollowUpTarget;
  onOpenDetails: () => void;
  onMessage: (message: string) => void;
  dateFormat: SupportedDateFormat;
  locale: Locale;
  dict: Dictionary;
}) {
  const m = dict.members;
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<React.CSSProperties>({});
  const [pending, startTransition] = useTransition();
  const [pickingDate, setPickingDate] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const offersExtension =
    member.status === "OVERDUE" && !member.activeExtension;

  function place() {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rtl = document.documentElement.dir === "rtl";
    const below = window.innerHeight - rect.bottom;
    const style: React.CSSProperties = rtl
      ? { left: Math.max(8, rect.left) }
      : { right: Math.max(8, window.innerWidth - rect.right) };
    // Open upward when there is not room below, so the last rows of a page do
    // not push the menu off the bottom of the screen.
    if (below < 320 && rect.top > below)
      style.bottom = window.innerHeight - rect.top + 6;
    else style.top = rect.bottom + 6;
    setPosition(style);
  }

  useEffect(() => {
    if (!open) return;
    place();
    panelRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();

    function close() {
      setOpen(false);
    }
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        !panelRef.current?.contains(target) &&
        !triggerRef.current?.contains(target)
      )
        close();
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
        triggerRef.current?.focus();
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      const items = Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ??
          [],
      );
      const index = items.indexOf(document.activeElement as HTMLElement);
      const next = event.key === "ArrowDown" ? index + 1 : index - 1;
      items[(next + items.length) % items.length]?.focus();
      event.preventDefault();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    // A menu anchored to a button that has scrolled away would float in space.
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const done = () => setOpen(false);

  return (
    <div className="actions-menu">
      <button
        ref={triggerRef}
        type="button"
        className="icon-button actions-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={fill(m.moreActionsLabel, { name: member.name })}
        title={m.moreActions}
        disabled={pending}
        onClick={() => {
          setPickingDate(false);
          setOpen((was) => !was);
        }}
      >
        <MoreIcon />
      </button>

      {open ? (
        <div
          ref={panelRef}
          id={menuId}
          className="actions-menu__panel"
          role="menu"
          aria-label={m.moreActions}
          style={position}
        >
          {pickingDate ? (
            <ExtendUntilForm
              memberId={member.id}
              dict={dict}
              onCancel={() => setPickingDate(false)}
              onDone={(message, ok) => {
                if (ok) {
                  done();
                  setPickingDate(false);
                }
                onMessage(message);
              }}
            />
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  done();
                  onOpenDetails();
                }}
              >
                {m.viewDetails}
              </button>

              {offersExtension || member.activeExtension ? (
                <hr role="separator" />
              ) : null}
              {offersExtension
                ? EXTENSION_PRESETS.map((days) => (
                    <button
                      key={days}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        done();
                        startTransition(async () => {
                          const result = await extendMemberAction({
                            memberId: member.id,
                            days,
                          });
                          if (result.ok) onMessage(result.message);
                        });
                      }}
                    >
                      {fill(m.extendBy, {
                        days: formatPlural(days, locale, dict.days),
                      })}
                    </button>
                  ))
                : null}
              {offersExtension ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setPickingDate(true)}
                >
                  {m.extendToDate}
                </button>
              ) : null}
              {member.activeExtension ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    done();
                    startTransition(async () => {
                      const result = await undoExtensionAction(member.id);
                      if (result.ok) onMessage(result.message);
                    });
                  }}
                >
                  {m.undoExtension}
                  <small>
                    {fill(m.extendedUntil, {
                      date: formatDate(
                        member.activeExtension,
                        dateFormat,
                        locale,
                      ),
                    })}
                  </small>
                </button>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
