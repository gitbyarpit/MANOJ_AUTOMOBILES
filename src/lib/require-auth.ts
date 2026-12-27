
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export async function requireMechanic() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "MECHANIC") {
    redirect("/");
  }

  return session;
}

export async function requireAdmin() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "ADMIN") {
    redirect("/");
  }

  return session;
}
