import { redirect } from "next/navigation";
import { hasValidSession } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authed = await hasValidSession();
  if (!authed) {
    redirect("/login");
  }
  return <>{children}</>;
}
