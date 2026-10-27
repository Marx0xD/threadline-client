import type { Metadata } from "next";
import { RegistrationForm } from "@/features/auth/components/registration-form";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return <RegistrationForm />;
}
