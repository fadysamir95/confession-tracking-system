import { describe, expect, it } from "vitest";
import { getDictionary } from "@/lib/i18n";
import { buildWhatsAppAppointmentUrl } from "@/lib/whatsapp";

const options = (locale: "ar" | "en") => ({
  countryCode: "20",
  dateFormat: "DD/MM/YYYY" as const,
  locale,
  dict: getDictionary(locale),
});

function message(url: string | null): string {
  return decodeURIComponent(new URL(url!).searchParams.get("text") ?? "");
}

describe("appointment message on WhatsApp", () => {
  it("names the person, the date and the weekday", () => {
    const url = buildWhatsAppAppointmentUrl(
      { name: "Mina Gerges", phone: "01012345678" },
      "2026-12-23",
      options("en"),
    );
    expect(url).toMatch(/^https:\/\/wa\.me\/201012345678\?text=/);
    const text = message(url);
    expect(text).toContain("Mina Gerges");
    expect(text).toContain("Wednesday");
    expect(text).toContain("23/12/2026");
  });

  it("is written in the priest's language", () => {
    const text = message(
      buildWhatsAppAppointmentUrl({ name: "مينا", phone: "01012345678" }, "2026-12-23", options("ar")),
    );
    expect(text).toContain("مينا");
    expect(text).toContain("الأربعاء");
  });

  it("offers nothing for someone with no usable number", () => {
    expect(
      buildWhatsAppAppointmentUrl({ name: "A", phone: null }, "2026-12-23", options("en")),
    ).toBeNull();
    expect(
      buildWhatsAppAppointmentUrl({ name: "A", phone: "12" }, "2026-12-23", options("en")),
    ).toBeNull();
  });
});
