import { describe, expect, it } from "vitest";
import { foldDigits } from "@/lib/text-fold";
import { normalizePhone } from "@/lib/utils";
import { memberCreateSchema } from "@/lib/validation";
import { normalizePhoneForWhatsApp } from "@/lib/whatsapp";

describe("Arabic keyboard input", () => {
  it("folds Arabic-Indic and Persian digits", () => {
    expect(foldDigits("٠١٠٠١٢٣٤٥٦٧")).toBe("01001234567");
    expect(foldDigits("۰۱۰۰۱۲۳۴۵۶۷")).toBe("01001234567");
  });

  it("treats a phone typed in Arabic digits as the same number", () => {
    expect(normalizePhone("٠١٠٠ ١٢٣ ٤٥٦٧")).toBe(normalizePhone("0100 123 4567"));
    expect(normalizePhoneForWhatsApp("٠١٠٠١٢٣٤٥٦٧", "20")).toBe("201001234567");
  });

  it("accepts such a phone in the form and stores it with ASCII digits", () => {
    const parsed = memberCreateSchema.safeParse({ name: "مريم", phone: "٠١٠٠١٢٣٤٥٦٧" });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.phone).toBe("01001234567");
  });
});
