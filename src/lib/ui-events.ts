/**
 * Page-level requests that a control far from the panel makes of the dashboard,
 * sent as window events so a button deep in a table row does not need the panel's
 * state threaded down to it.
 */
export const OPEN_ADD_MEMBER = "open-add-member";
export const OPEN_EDIT_MEMBER = "edit-member";

export function requestEditMember(id: string): void {
  window.dispatchEvent(new CustomEvent(OPEN_EDIT_MEMBER, { detail: { id } }));
}
