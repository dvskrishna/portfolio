import { describe, expect, it } from 'vitest';
import { contactEmail, validateContact } from '@/lib/contact';

const good = {
  name: ' Ada Test ',
  organisation: '',
  phone: '',
  email: 'ada@example.com',
  linkedin: '',
  message: 'An idea worth talking about.',
  mode: 'email',
};

describe('validateContact', () => {
  it('accepts a minimal message and trims it', () => {
    const r = validateContact(good);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.name).toBe('Ada Test');
  });

  it('names each broken field', () => {
    const r = validateContact({ ...good, name: '', email: 'nope', message: 'hi', mode: 'fax' });
    expect(r).toEqual({
      ok: false,
      errors: { name: 'name', email: 'email', message: 'message', mode: 'mode' },
    });
  });

  it('needs a phone number only when a phone call is chosen', () => {
    expect(validateContact({ ...good, mode: 'phone' })).toMatchObject({
      ok: false,
      errors: { phone: 'phoneNeeded' },
    });
    expect(validateContact({ ...good, mode: 'phone', phone: '+44 20 7946 0000' }).ok).toBe(true);
    expect(validateContact({ ...good, phone: 'call me' })).toMatchObject({
      errors: { phone: 'phone' },
    });
  });

  it('accepts LinkedIn links with or without a scheme and rejects other sites', () => {
    const ok = validateContact({ ...good, linkedin: 'linkedin.com/in/ada' });
    expect(ok.ok && ok.data.linkedin).toBe('https://linkedin.com/in/ada');
    expect(validateContact({ ...good, linkedin: 'https://example.com/in/ada' }).ok).toBe(false);
    expect(validateContact({ ...good, linkedin: 'javascript:alert(1)' }).ok).toBe(false);
  });

  it('rejects input that is not an object', () => {
    expect(validateContact(null).ok).toBe(false);
    expect(validateContact('x').ok).toBe(false);
  });
});

describe('contactEmail', () => {
  it('keeps the subject on one line and lists every field', () => {
    const r = validateContact({ ...good, name: 'Ada\nBcc: x', organisation: 'Test Co' });
    if (!r.ok) throw new Error('expected valid');
    const { subject, text } = contactEmail(r.data);
    expect(subject).not.toMatch(/[\r\n]/);
    expect(text).toContain('Email: ada@example.com');
    expect(text).toContain('Prefers: Email');
    expect(text).toContain('An idea worth talking about.');
  });
});
