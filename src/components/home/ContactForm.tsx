'use client';

import { useRef, useState } from 'react';
import type { ContactErrorKey, ContactField } from '@/lib/contact';
import styles from './ContactForm.module.css';

type Mode = 'email' | 'phone' | 'video' | 'linkedin';
export type ContactFormCopy = {
  heading: string;
  name: string;
  organisation: string;
  phone: string;
  email: string;
  linkedin: string;
  linkedinPlaceholder: string;
  optional: string;
  message: string;
  messagePlaceholder: string;
  modeLabel: string;
  modes: ReadonlyArray<{ value: Mode; label: string }>;
  submit: string;
  sending: string;
  privacy: string;
  sentHeading: string;
  sentLine: string;
  back: string;
  failed: string;
  unavailable: string;
  errors: Record<ContactErrorKey, string>;
};

type Status = 'idle' | 'sending' | 'sent';

/** The contact form. It posts to /api/contact; without script the browser posts it as a normal form. */
export function ContactForm({ copy }: { copy: ContactFormCopy }) {
  const [status, setStatus] = useState<Status>('idle');
  const [mode, setMode] = useState<Mode | ''>('');
  const [errors, setErrors] = useState<Partial<Record<ContactField, ContactErrorKey>>>({});
  const [problem, setProblem] = useState('');
  const doneRef = useRef<HTMLDivElement>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    setStatus('sending');
    setErrors({});
    setProblem('');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(formEl).entries())),
      });
      const body = (await response.json()) as {
        ok: boolean;
        reason?: string;
        errors?: Partial<Record<ContactField, ContactErrorKey>>;
      };
      if (body.ok) {
        setStatus('sent');
        requestAnimationFrame(() => doneRef.current?.focus());
        return;
      }
      setStatus('idle');
      if (body.errors) setErrors(body.errors);
      else setProblem(body.reason === 'unavailable' ? copy.unavailable : copy.failed);
    } catch {
      setStatus('idle');
      setProblem(copy.failed);
    }
  }

  if (status === 'sent') {
    return (
      <div ref={doneRef} tabIndex={-1} role="status" className={styles.done}>
        <h3>{copy.sentHeading}</h3>
        <p>{copy.sentLine}</p>
      </div>
    );
  }

  const err = (field: ContactField) => {
    const key = errors[field];
    return key ? (
      <span id={`contact-${field}-error`} className={styles.error}>
        {copy.errors[key]}
      </span>
    ) : null;
  };
  const aria = (field: ContactField) =>
    errors[field]
      ? ({ 'aria-invalid': true, 'aria-describedby': `contact-${field}-error` } as const)
      : {};

  return (
    <form className={styles.form} action="/api/contact" method="post" onSubmit={onSubmit}>
      <h3 className={styles.title}>{copy.heading}</h3>

      <div className={styles.pair}>
        <label className={styles.field}>
          <span>{copy.name}</span>
          <input name="name" autoComplete="name" required maxLength={100} {...aria('name')} />
          {err('name')}
        </label>
        <label className={styles.field}>
          <span>
            {copy.organisation} <small>({copy.optional})</small>
          </span>
          <input name="organisation" autoComplete="organization" maxLength={150} />
        </label>
      </div>

      <div className={styles.pair}>
        <label className={styles.field}>
          <span>
            {copy.email}
          </span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={200}
            {...aria('email')}
          />
          {err('email')}
        </label>
        <label className={styles.field}>
          <span>
            {copy.phone} {mode !== 'phone' && <small>({copy.optional})</small>}
          </span>
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            required={mode === 'phone'}
            {...aria('phone')}
          />
          {err('phone')}
        </label>
      </div>

      <label className={styles.field}>
        <span>
          {copy.linkedin} <small>({copy.optional})</small>
        </span>
        <input
          name="linkedin"
          inputMode="url"
          autoComplete="url"
          maxLength={250}
          placeholder={copy.linkedinPlaceholder}
          {...aria('linkedin')}
        />
        {err('linkedin')}
      </label>

      <label className={styles.field}>
        <span>{copy.message}</span>
        <textarea
          name="message"
          rows={5}
          required
          maxLength={3000}
          placeholder={copy.messagePlaceholder}
          {...aria('message')}
        />
        {err('message')}
      </label>

      <fieldset className={styles.modes}>
        <legend>{copy.modeLabel}</legend>
        <div>
          {copy.modes.map((m, index) => (
            <label key={m.value} className={styles.mode}>
              <input
                type="radio"
                name="mode"
                value={m.value}
                required={index === 0}
                checked={mode === m.value}
                onChange={() => setMode(m.value)}
              />
              <span>{m.label}</span>
            </label>
          ))}
        </div>
        {err('mode')}
      </fieldset>

      {/* A trap for bots: people never see or fill this. */}
      <div className={styles.trap} aria-hidden="true">
        <input name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div className={styles.actions}>
        <button type="submit" className={styles.submit} disabled={status === 'sending'}>
          {status === 'sending' ? copy.sending : copy.submit}{' '}
          <span aria-hidden="true">→</span>
        </button>
      </div>
      {problem && (
        <p role="alert" className={styles.problem}>
          {problem}
        </p>
      )}
      <p className={styles.privacy}>{copy.privacy}</p>
    </form>
  );
}
