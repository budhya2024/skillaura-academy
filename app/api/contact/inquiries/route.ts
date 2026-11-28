import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { contactInquiries } from "@/db/schema/contactInquiries";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

/**
 * POST /api/contact/inquiries
 * Public contact form submission
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, mobile, subject, message } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }
    if (!mobile || mobile.length < 10) {
      return NextResponse.json({ error: "Valid phone number is required" }, { status: 400 });
    }
    if (!subject || !subject.trim()) {
      return NextResponse.json({ error: "Subject is required" }, { status: 400 });
    }
    if (!message || !message.trim()) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const inquiryId = `inq-${Date.now()}`;
    const [inquiry] = await db
      .insert(contactInquiries)
      .values({
        inquiryId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        mobile: mobile.trim(),
        subject: subject.trim(),
        message: message.trim(),
        status: "unread",
      })
      .returning();

    return NextResponse.json({
      success: true,
      message: "Your inquiry has been submitted successfully.",
      data: inquiry,
    });
  } catch (err) {
    console.error("Contact inquiry submission error:", err);
    return NextResponse.json(
      { error: "Failed to submit inquiry" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/contact/inquiries
 * Super-admin: list all contact inquiries
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    const inquiries = await db.query.contactInquiries.findMany({
      where: status ? eq(contactInquiries.status, status as "unread" | "read") : undefined,
      orderBy: (inquiries, { desc }) => [desc(inquiries.createdAt)],
    });

    return NextResponse.json({ success: true, data: inquiries });
  } catch (err) {
    console.error("Contact inquiries list error:", err);
    return NextResponse.json(
      { error: "Failed to fetch inquiries" },
      { status: 500 }
    );
  }
}
