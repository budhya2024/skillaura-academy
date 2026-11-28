export interface ContactInquiry {
  id: string; // inquiryId (e.g. "inq-101")
  name: string;
  email: string;
  mobile: string;
  subject: string;
  message: string;
  createdAt: string;
  timestamp: number;
  status: "unread" | "read";
}

const API_BASE = "/api/contact/inquiries";

/**
 * Fetch all contact inquiries (super-admin).
 */
export async function getContactInquiries(): Promise<ContactInquiry[]> {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const res = await fetch(API_BASE, { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    const items = data.data || [];
    return items.map((item: any) => ({
      id: item.inquiryId,
      name: item.name,
      email: item.email,
      mobile: item.mobile,
      subject: item.subject,
      message: item.message,
      createdAt: item.createdAt,
      timestamp: new Date(item.createdAt).getTime(),
      status: item.status,
    }));
  } catch (e) {
    console.error("Failed to fetch contact inquiries", e);
    return [];
  }
}

/**
 * Submit a new contact inquiry (public).
 */
export async function addContactInquiry(
  inquiry: Omit<ContactInquiry, "id" | "createdAt" | "timestamp" | "status">
): Promise<ContactInquiry | null> {
  try {
    const res = await fetch(API_BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(inquiry),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to submit inquiry");
    }
    const data = await res.json();
    const item = data.data;
    return {
      id: item.inquiryId,
      name: item.name,
      email: item.email,
      mobile: item.mobile,
      subject: item.subject,
      message: item.message,
      createdAt: item.createdAt,
      timestamp: new Date(item.createdAt).getTime(),
      status: item.status,
    };
  } catch (e) {
    console.error("Failed to add contact inquiry", e);
    return null;
  }
}

/**
 * Update inquiry status (super-admin).
 */
export async function updateInquiryStatus(
  id: string,
  status: "unread" | "read"
): Promise<void> {
  try {
    // Find the inquiry by inquiryId to get the numeric DB id
    const inquiries = await getContactInquiries();
    const inquiry = inquiries.find((i) => i.id === id);
    if (!inquiry) return;

    // We need the numeric DB id. Fetch from API to get it
    const res = await fetch(API_BASE, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    const items = data.data || [];
    const dbItem = items.find((i: any) => i.inquiryId === id);
    if (!dbItem) return;

    await fetch(`${API_BASE}/${dbItem.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  } catch (e) {
    console.error("Failed to update inquiry status", e);
  }
}

/**
 * Delete an inquiry (super-admin).
 */
export async function deleteContactInquiry(id: string): Promise<void> {
  try {
    const res = await fetch(API_BASE, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    const items = data.data || [];
    const dbItem = items.find((i: any) => i.inquiryId === id);
    if (!dbItem) return;

    await fetch(`${API_BASE}/${dbItem.id}`, {
      method: "DELETE",
    });
  } catch (e) {
    console.error("Failed to delete contact inquiry", e);
  }
}
