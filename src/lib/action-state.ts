export interface ActionState {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string[]>;
  /** After recording attendance: WhatsApp with the next appointment written in, if the person has a number. */
  appointmentUrl?: string;
  /** The next appointment (`YYYY-MM-DD`), for the confirmation to name. */
  nextDate?: string;
}

export const INITIAL_ACTION_STATE: ActionState = {
  ok: false,
  message: "",
};
