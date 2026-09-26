import SignInForm from "@/components/auth/SignInForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Next.js SignIn Page | Admin Dashboard",
  description: "This is Next.js Signin Page for Admin Dashboard Template",
};

export default function SignIn() {
  return <SignInForm />;
}
