// The contact form: one validator for the browser and the server, and the text of the email.
import { z } from 'zod';

export const CONTACT_MODES = ['email', 'phone', 'video', 'linkedin'] as const;
export type ContactMode = (typeof CONTACT_MODES)[number];

export type ContactField = 'name' | 'email' | 'phone' | 'linkedin' | 'message' | 'mode';
/** The key of `site.idea.form.errors` to show for a field. */
export type ContactErrorKey = ContactField | 'phoneNeeded';
export type ContactData = {
  name: string;
  organisation: string;
  phone: string;
  email: string;
  linkedin: string;
  message: string;
  mode: ContactMode;
};
export type ContactResult =
  | { ok: true; data: ContactData }
  | { ok: false; errors: Partial<Record<ContactField, ContactErrorKey>> };

const emailSchema = z.email();
const PHONE = /^\+?[\d\s().-]{6,24}$/;

const clean = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.replace(/\r\n/g, '\n').trim().slice(0, max) : '';

/** Accepts "linkedin.com/in/x" as well as a full link; returns an https link or null. */
function linkedinUrl(raw: string): string | null {
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function validateContact(input: unknown): ContactResult {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const errors: Partial<Record<ContactField, ContactErrorKey>> = {};

  const name = clean(raw.name, 100);
  const organisation = clean(raw.organisation, 150);
  const phone = clean(raw.phone, 30);
  const email = clean(raw.email, 200);
  const linkedinRaw = clean(raw.linkedin, 250);
  const message = clean(raw.message, 3000);
  const mode = CONTACT_MODES.find((m) => m === raw.mode);

  if (!name) errors.name = 'name';
  if (!emailSchema.safeParse(email).success) errors.email = 'email';
  if (phone && !PHONE.test(phone)) errors.phone = 'phone';
  let linkedin = '';
  if (linkedinRaw) {
    const url = linkedinUrl(linkedinRaw);
    if (url) linkedin = url;
    else errors.linkedin = 'linkedin';
  }
  if (message.length < 5) errors.message = 'message';
  if (!mode) errors.mode = 'mode';
  else if (mode === 'phone' && !phone && !errors.phone) errors.phone = 'phoneNeeded';

  if (Object.keys(errors).length > 0 || !mode) return { ok: false, errors };
  return { ok: true, data: { name, organisation, phone, email, linkedin, message, mode } };
}

const MODE_LABEL: Record<ContactMode, string> = {
  email: 'Email',
  phone: 'Phone call',
  video: 'Video call',
  linkedin: 'LinkedIn message',
};

/** Subject and plain-text body of the email sent to Krish. */
export function contactEmail(data: ContactData): { subject: string; text: string } {
  const subject = `Portfolio message from ${data.name}${data.organisation ? `, ${data.organisation}` : ''}`
    .replace(/[\r\n]+/g, ' ')
    .slice(0, 180);
  const text = [
    `Name: ${data.name}`,
    `Organisation: ${data.organisation || '-'}`,
    `Email: ${data.email}`,
    `Phone: ${data.phone || '-'}`,
    `LinkedIn: ${data.linkedin || '-'}`,
    `Prefers: ${MODE_LABEL[data.mode]}`,
    '',
    data.message,
    '',
  ].join('\n');
  return { subject, text };
}
