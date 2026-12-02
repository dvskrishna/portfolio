import { content } from '@/content';
import { contactEmail, validateContact } from '@/lib/contact';

// Sends the contact form to Krish's inbox through Resend's HTTP API. Nothing is stored, and the
// visitor's address is not logged. Without RESEND_API_KEY the form reports that it is unavailable.
export const runtime = 'nodejs';

const form = content.site.idea.form;

function page(heading: string, line: string, status: number): Response {
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(heading)}</title><body style="font:18px/1.5 system-ui,sans-serif;max-width:34rem;margin:15vh auto;padding:0 22px"><h1>${esc(heading)}</h1><p>${esc(line)}</p><p><a href="/#idea">${esc(form.back)}</a></p></body></html>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8' } });
}

export async function POST(request: Request): Promise<Response> {
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const type = request.headers.get('content-type') ?? '';

  let input: unknown;
  try {
    if (type.includes('application/json')) input = await request.json();
    else input = Object.fromEntries((await request.formData()).entries());
  } catch {
    input = {};
  }

  const reply = (status: number, body: Record<string, unknown>, heading: string, line: string) =>
    wantsJson ? Response.json(body, { status }) : page(heading, line, status);

  // Hidden field that people leave empty. A bot fills it; answer as if sent and do nothing.
  const trap = (input as Record<string, unknown>)?.website;
  if (typeof trap === 'string' && trap !== '') {
    return reply(200, { ok: true }, form.sentHeading, form.sentLine);
  }

  const result = validateContact(input);
  if (!result.ok) {
    const first = Object.values(result.errors)[0];
    return reply(
      400,
      { ok: false, reason: 'invalid', errors: result.errors },
      form.heading,
      first ? form.errors[first] : form.failed,
    );
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) return reply(503, { ok: false, reason: 'unavailable' }, form.heading, form.unavailable);

  const { subject, text } = contactEmail(result.data);
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM ?? 'Portfolio <onboarding@resend.dev>',
        to: [process.env.CONTACT_TO_EMAIL ?? content.site.email],
        reply_to: result.data.email,
        subject,
        text,
      }),
    });
    if (!response.ok) throw new Error(`mail provider answered ${response.status}`);
  } catch {
    return reply(502, { ok: false, reason: 'failed' }, form.heading, form.failed);
  }
  return reply(200, { ok: true }, form.sentHeading, form.sentLine);
}
