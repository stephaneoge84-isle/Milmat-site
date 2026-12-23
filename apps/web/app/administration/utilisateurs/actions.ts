"use server";
import { resetPassword } from "@/lib/administration";

export async function resetPasswordAction(authUserId: string) {
  if (typeof authUserId !== "string" || authUserId.length < 1 || authUserId.length > 128) return null;
  return resetPassword(authUserId);
}
