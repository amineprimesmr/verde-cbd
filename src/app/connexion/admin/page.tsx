import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";
import { AdminLoginForm } from "@/components/auth/admin-login-form";

export const metadata: Metadata = { title: "Accès administrateur", robots: NOINDEX };

export default function AdminLoginPage() {
  return <AdminLoginForm />;
}
