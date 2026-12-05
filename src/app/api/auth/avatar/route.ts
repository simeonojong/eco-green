import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, logAudit } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    ensureSeeded();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const fd = await req.formData();
    const file = fd.get("avatar");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    }

    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      return NextResponse.json({ error: "Only JPG, PNG, WebP, or GIF images are allowed." }, { status: 400 });
    }

    if (file.size > 1.5 * 1024 * 1024) {
      return NextResponse.json({ error: "Image must be 1.5MB or smaller." }, { status: 400 });
    }

    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const dataUrl = `data:${file.type};base64,${base64}`;

    const db = getDb();
    db.prepare("UPDATE users SET avatar_url = ?, updated_at = datetime('now') WHERE id = ?").run(
      dataUrl,
      user.id
    );

    logAudit({ user, action: "UPDATE_PROFILE_PICTURE", entityType: "user", entityId: user.id });
    return NextResponse.json({ avatarUrl: dataUrl });
  } catch (err) {
    console.error("Avatar upload error:", err);
    return NextResponse.json({ error: "Failed to upload picture." }, { status: 500 });
  }
}
