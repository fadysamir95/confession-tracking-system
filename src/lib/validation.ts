import { z } from "zod";
import { APPOINTMENT_KINDS, MAX_APPOINTMENT_DAYS } from "@/lib/appointments";
import { EXTENSION_PRESETS, PRIEST_TITLES, TEMPLATE_PLACEHOLDERS } from "@/lib/constants";
import { foldDigits } from "@/lib/text-fold";
import { differenceInCalendarDays, isValidIsoDate, isValidTimeZone } from "@/lib/dates";
import {
  codeMessage,
  readCodedMessage,
  type CodedValidationFailure,
} from "@/lib/validation-codes";

const optionalText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().trim().max(max).optional(),
  );

const optionalInteger = (minimum: number, maximum: number) =>
  z.preprocess((value) => {
    if (value === undefined || value === null || value === "") return undefined;
    if (typeof value === "string") return Number(value);
    return value;
  }, z.number().int().min(minimum).max(maximum).optional());

const phoneSchema = z
  .string()
  .trim()
  .max(30)
  // Stored with ASCII digits whatever keyboard the number was typed on, so the
  // roster, search, WhatsApp links and CSV export all see one form.
  .transform(foldDigits)
  .refine((value) => {
    const digits = value.replace(/\D/g, "");
    return digits.length >= 7 && digits.length <= 15;
  }, codeMessage("phoneInvalid"));

export const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(200),
});

export const twoFactorCodeSchema = z.object({
  // An authenticator code or a recovery code; the server tells them apart.
  code: z.string().trim().min(6).max(20),
});

export const disableTwoFactorSchema = twoFactorCodeSchema.extend({
  password: z.string().min(1).max(200),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
});

/**
 * Password rule (at least 8 characters, with a letter and a number) for any newly chosen password, whether it arrives
 * through sign-up, a reset or an in-app change. Centralised so the three paths
 * cannot drift apart.
 */
export const newPasswordSchema = z
  .string()
  .min(8, codeMessage("passwordMin"))
  .max(200)
  .regex(/\p{L}/u, codeMessage("passwordLetter"))
  .regex(/\d/, codeMessage("passwordNumber"));

/**
 * Sign-up. The invitation code is the only thing that decides which tenant the
 * new account lands in; there is deliberately no tenant id, slug or "join
 * existing parish" field to submit, because a client-chosen tenant is exactly
 * the value this system must never accept from a request.
 */
export const registrationSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .min(1, codeMessage("inviteRequired"))
    .max(64)
    .transform((value) => value.toUpperCase().replace(/[^0-9A-Z]/g, "")),
  name: z.string().trim().min(2, codeMessage("nameRequired")).max(120),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: newPasswordSchema,
  title: z.enum(PRIEST_TITLES),
  birthDate: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, codeMessage("invalidDate"))
      .refine(isValidIsoDate, codeMessage("invalidDate"))
      .refine(
        (value) => value >= "1900-01-01" && value <= new Date().toISOString().slice(0, 10),
        codeMessage("invalidDate"),
      )
      .optional(),
  ),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10).max(200),
  password: newPasswordSchema,
});

export const inviteCreateSchema = z.object({
  email: optionalText(254).pipe(z.string().email().max(254).optional()),
  role: z.enum(["PRIEST", "TENANT_ADMIN"]).default("PRIEST"),
  maxUses: z.coerce.number().int().min(1).max(50).default(1),
  validityDays: z.coerce.number().int().min(1).max(90).default(14),
});

export const memberCreateSchema = z.object({
  name: z.string().trim().min(2, codeMessage("nameRequired")).max(120),
  phone: optionalText(30).pipe(phoneSchema.optional()),
  customIntervalDays: optionalInteger(1, 365),
  lastConfessionDate: optionalText(10).refine(
    (value) => value === undefined || isValidIsoDate(value),
    codeMessage("invalidDate"),
  ),
  administrativeNote: optionalText(280),
});

export const memberUpdateSchema = memberCreateSchema
  .omit({ lastConfessionDate: true })
  .extend({
    id: z.string().cuid(),
    // Empty means "work it out from the allowed interval".
    nextConfessionDate: optionalText(10).refine(
      (value) => value === undefined || isValidIsoDate(value),
      codeMessage("invalidDate"),
    ),
  });

export const undoConfessionSchema = z.object({
  memberId: z.string().cuid(),
  confessionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(isValidIsoDate, codeMessage("invalidDate")),
});

export const recordConfessionSchema = undoConfessionSchema.extend({
  nextConfessionDate: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, codeMessage("invalidDate"))
      .refine(isValidIsoDate, codeMessage("invalidDate"))
      .optional(),
  ),
});

export const deleteRecordSchema = z.object({
  memberId: z.string().cuid(),
  recordId: z.string().cuid(),
});

export const memberIdSchema = z.string().cuid();

export const extendUntilSchema = z.object({
  memberId: z.string().cuid(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(isValidIsoDate, codeMessage("invalidDate")),
});

export const extendMemberSchema = z.object({
  memberId: z.string().cuid(),
  days: z
    .number()
    .int()
    .refine((days) => (EXTENSION_PRESETS as readonly number[]).includes(days), {
      // The list is interpolated rather than written into the sentence, so the
      // two dictionaries can each place it where their own grammar wants it and
      // neither has to be edited when a preset is added.
      message: codeMessage("extensionNotOffered", { list: EXTENSION_PRESETS.join(", ") }),
    }),
});

export const settingsSchema = z
  .object({
    defaultIntervalDays: z.coerce.number().int().min(1).max(365),
    dueSoonThresholdDays: z.coerce.number().int().min(0).max(90),
    timezone: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .refine(isValidTimeZone, codeMessage("timezoneInvalid")),
    dateFormat: z.enum(["DD/MM/YYYY", "D MMM YYYY"]),
    // 0 (Sunday) to 6 (Saturday); a checkbox group, so it arrives as a list or not at all.
    noConfessionWeekdays: z
      .array(z.coerce.number().int().min(0).max(6))
      .default([])
      .transform((days) => [...new Set(days)].sort((a, b) => a - b)),
    whatsappCountryCode: z
      .string()
      .trim()
      .regex(/^\d{1,4}$/, codeMessage("countryCodeInvalid")),
    whatsappTemplate: z
      .string()
      .trim()
      .min(1, codeMessage("templateRequired"))
      .max(1_000)
      .superRefine((value, context) => {
        const placeholders = Array.from(
          value.matchAll(/{{\s*([^{}]+?)\s*}}/g),
          (match) => match[1],
        );
        const known = new Set<string>(TEMPLATE_PLACEHOLDERS);
        const unknown = placeholders.find((placeholder) => !known.has(placeholder));
        if (unknown) {
          context.addIssue({
            code: "custom",
            message: codeMessage("unknownPlaceholder", { token: `{{${unknown}}}` }),
          });
        }
        if (!placeholders.includes("name")) {
          context.addIssue({
            code: "custom",
            message: codeMessage("templateNeedsName", { nameToken: "{{name}}" }),
          });
        }
      }),
  })
  .superRefine((value, context) => {
    if (value.dueSoonThresholdDays >= value.defaultIntervalDays) {
      context.addIssue({
        code: "custom",
        path: ["dueSoonThresholdDays"],
        message: codeMessage("thresholdTooHigh"),
      });
    }
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(200),
    newPassword: z
      .string()
      .min(12, codeMessage("passwordMin"))
      .max(200)
      .regex(/[a-z]/, codeMessage("passwordLower"))
      .regex(/[A-Z]/, codeMessage("passwordUpper"))
      .regex(/\d/, codeMessage("passwordNumber"))
      .regex(/[^A-Za-z0-9]/, codeMessage("passwordSymbol")),
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    path: ["newPassword"],
    message: codeMessage("passwordSame"),
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegistrationInput = z.infer<typeof registrationSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type InviteCreateInput = z.infer<typeof inviteCreateSchema>;
export type MemberCreateInput = z.infer<typeof memberCreateSchema>;
export type MemberUpdateInput = z.infer<typeof memberUpdateSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export function formDataToObject(formData: FormData): Record<string, FormDataEntryValue> {
  return Object.fromEntries(formData.entries());
}

/**
 * Recovers a code from the first issue in a Zod error.
 *
 * A message stamped with `codeMessage` is the preferred source: it knows exactly
 * which rule a schema author meant. Everything else is inferred from the issue's
 * own `code`, which is how bounds declared without a custom message still come
 * out as "at least {min} characters" in the reader's language instead of Zod's
 * built-in English.
 */
function codeFromIssueKind(issue: z.core.$ZodIssue): CodedValidationFailure {
  switch (issue.code) {
    case "too_small": {
      const minimum = "minimum" in issue ? Number(issue.minimum) : undefined;
      return {
        code: "tooShort",
        params: minimum === undefined ? {} : { min: minimum },
      };
    }
    case "too_big": {
      const maximum = "maximum" in issue ? Number(issue.maximum) : undefined;
      return {
        code: "tooLong",
        params: maximum === undefined ? {} : { max: maximum },
      };
    }
    case "invalid_format":
      return "format" in issue && issue.format === "email"
        ? { code: "emailInvalid", params: {} }
        : { code: "invalidInput", params: {} };
    default:
      return { code: "invalidInput", params: {} };
  }
}

export function firstValidationFailure(error: z.ZodError): CodedValidationFailure {
  const issue = error.issues[0];
  if (!issue) return { code: "invalidInput", params: {} };
  return readCodedMessage(issue.message) ?? codeFromIssueKind(issue);
}

const isoDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, codeMessage("invalidDate"))
  .refine(isValidIsoDate, codeMessage("invalidDate"));

/** One appointment of the diary: a meeting, a baptism, a trip, or another kind of its own. */
const appointmentFields = z.object({
  kind: z.enum(APPOINTMENT_KINDS),
  date: isoDay,
  endDate: z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), isoDay.optional()),
  time: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, codeMessage("invalidInput")).optional(),
  ),
  // Only the kind "other" has a name of its own: what kind of appointment it is.
  name: z.preprocess((value) => (typeof value === "string" ? value : ""), z.string().trim().max(120)),
  // Who it is for: a person from the list, or a few words when they are not in it.
  memberId: z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), z.string().cuid().optional()),
  notes: z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), z.string().trim().max(120).optional()),
  blocksConfessions: z.preprocess(
    (value) => value === "on" || value === "true" || value === true,
    z.boolean(),
  ),
  // "all": no confessions for the whole appointment; "part": only between blockFrom and blockTo.
  blockScope: z.preprocess((value) => (value === "part" ? "part" : "all"), z.enum(["all", "part"])),
  blockFrom: z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), isoDay.optional()),
  blockTo: z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), isoDay.optional()),
});

type AppointmentFields = z.infer<typeof appointmentFields>;

function checkAppointment<T extends AppointmentFields>(value: T, context: z.RefinementCtx): void {
  if (value.kind === "OTHER" && value.name === "") {
    context.addIssue({ code: "custom", path: ["name"], message: codeMessage("typeRequired") });
  }
  const last = value.endDate ?? value.date;
  if (
    last < value.date ||
    differenceInCalendarDays(last, value.date) + 1 > MAX_APPOINTMENT_DAYS
  ) {
    context.addIssue({ code: "custom", path: ["endDate"], message: codeMessage("dateRangeInvalid") });
    return;
  }
  if (value.blocksConfessions && value.blockScope === "part") {
    const { blockFrom, blockTo } = value;
    if (!blockFrom || !blockTo || blockFrom > blockTo || blockFrom < value.date || blockTo > last) {
      context.addIssue({ code: "custom", path: ["blockFrom"], message: codeMessage("blockOutsideRange") });
    }
  }
}

/** Keeps only what the chosen options use, so nothing stale is saved. */
function tidyAppointment<T extends AppointmentFields>(value: T) {
  const part = value.blocksConfessions && value.blockScope === "part";
  return {
    kind: value.kind,
    date: value.date,
    endDate: value.endDate && value.endDate !== value.date ? value.endDate : undefined,
    time: value.time,
    name: value.kind === "OTHER" ? value.name : "",
    memberId: value.memberId,
    notes: value.memberId ? undefined : value.notes,
    blocksConfessions: value.blocksConfessions,
    blockFrom: part ? value.blockFrom : undefined,
    blockTo: part ? value.blockTo : undefined,
  };
}

export const appointmentSchema = appointmentFields.superRefine(checkAppointment).transform(tidyAppointment);

export const updateAppointmentSchema = appointmentFields
  .extend({ id: z.string().cuid() })
  .superRefine(checkAppointment)
  .transform((value) => ({ id: value.id, ...tidyAppointment(value) }));

export const removeAppointmentSchema = z.object({ id: z.string().cuid() });
