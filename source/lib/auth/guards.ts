import "server-only";
import { notFound } from "next/navigation";
import { getCurrentPrincipal } from "./session";
import { canAccessAdmin, canAccessMembers } from "@/lib/membership";

export async function requireMember() {
  const principal = await getCurrentPrincipal();
  if (!canAccessMembers(principal)) notFound();
  return principal!;
}
export async function requireAdmin() {
  const principal = await getCurrentPrincipal();
  if (!canAccessAdmin(principal)) notFound();
  return principal!;
}
