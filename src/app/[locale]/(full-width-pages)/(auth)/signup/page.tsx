import { AuthForm } from "@/components/auth/AuthForm";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.signup");
  return { title: t("title") };
}

export default function SignUpPage() {
  return <AuthForm mode="signup" />;
}
