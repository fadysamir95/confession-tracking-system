import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { TwoFactorForm } from "@/components/auth/two-factor-form";
import { getRequestDictionary, getRequestLocale } from "@/lib/i18n-server";
import { getTenantContext } from "@/server/auth";
import { readPendingLogin } from "@/server/two-factor";

export async function generateMetadata() {
  const dict = await getRequestDictionary();
  return { title: dict.auth.twoFactor.title };
}

export default async function VerifyLoginPage() {
  if (await getTenantContext()) redirect("/");
  // Reached without a password step, or too late: start again.
  if (!(await readPendingLogin())) redirect("/login");

  const [locale, dict] = await Promise.all([getRequestLocale(), getRequestDictionary()]);
  const t = dict.auth.twoFactor;

  return (
    <AuthShell
      titleId="verify-title"
      eyebrow={t.eyebrow}
      heading={t.heading}
      intro={t.intro}
      privacy={dict.auth.privacyNotice}
      locale={locale}
      dict={dict}
      switcher={<Link href="/login">{t.back}</Link>}
    >
      <TwoFactorForm dict={dict} />
    </AuthShell>
  );
}
