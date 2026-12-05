import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionUser, logAudit } from "@/lib/auth";

export async function POST() {
  const user = await getSessionUser();
  if (user) {
    logAudit({ user, action: "LOGOUT", entityType: "user", entityId: user.id });
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
