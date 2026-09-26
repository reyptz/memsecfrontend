import SignUpForm from "@/components/auth/SignUpForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Next.js SignUp Page | Admin Dashboard",
  description: "This is Next.js SignUp Page for Admin Dashboard Template",
};

export default function SignUp() {
  return <SignUpForm />;
}
