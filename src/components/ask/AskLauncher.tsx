'use client';

import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import type { Content } from '@/content/schema';
import { useMounted } from '@/lib/client-hooks';
import { bubbleText, askPlace } from '@/lib/ask/bubble';
import { useAskPrinciple } from '@/lib/ask/context';
import { matchFaq, orderedFaq, type FaqEntry } from '@/lib/ask/matcher';
import type { AskMatch } from '@/lib/ask/search';
import face from '../../../assets/avatar-face.png';
import styles from './Ask.module.css';

type Props = {
  ask: Content['site']['ask'];
  email: string;
  principles: Content['principles'];
  faq: Content['faq'];
};

type Answer =
  | { kind: 'faq'; item: FaqEntry }
  | { kind: 'match'; match: AskMatch }
  | { kind: 'none' };

type Search = { search(question: string): AskMatch | null };

// The search code and the index are fetched the first time the panel opens, and kept.
let loading: Promise<Search> | null = null;
function loadSearch(): Promise<Search> {
  loading ??= Promise.all([
    import('@/lib/ask/search'),
    fetch('/ask-index.json').then((response) => {
      if (!response.ok) throw new Error(`ask-index.json: ${response.status}`);
      return response.json();
    }),
  ])
    .then(([module, records]) => module.createSearch(records))
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}

export function AskLauncher({ ask, email, principles, faq }: Props) {
  // Without script there is nothing to ask, so nothing is shown.
  const mounted = useMounted();
  const pathname = usePathname();
  const active = useAskPrinciple();
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [question, setQuestion] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();

  const place = askPlace(pathname);
  const shown = place === 'principles' ? principles[active ?? 0]! : null;
  const chips = orderedFaq(faq, shown?.faqId ?? null);

  const show = (from: HTMLElement | null) => {
    opener.current = from;
    setOpen(true);
    void loadSearch().catch(() => {});
  };
  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) opener.current?.focus();
  };

  // On opening, focus goes into the panel.
  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) close(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!mounted) return null;

  const faqAnswer = (item: FaqEntry | undefined) => item && setAnswer({ kind: 'faq', item });

  const toggle = (event: MouseEvent<HTMLButtonElement>) =>
    open ? close(true) : show(event.currentTarget);

  /** The bubble: on a page that shows principles, that principle's prepared answer. */
  const bubble = (event: MouseEvent<HTMLButtonElement>) => {
    show(event.currentTarget);
    if (shown) faqAnswer(faq.find((item) => item.id === shown.faqId));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const asked = question.trim();
    if (!asked) return;
    const prepared = matchFaq(asked, faq);
    if (prepared) return setAnswer({ kind: 'faq', item: prepared });
    try {
      const match = (await loadSearch()).search(asked);
      setAnswer(match ? { kind: 'match', match } : { kind: 'none' });
    } catch {
      setAnswer({ kind: 'none' });
    }
  };

  /** A link in an answer. On the page it names, it moves to the place at once. */
  const follow = (url: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    close(false);
    const [path, hash] = url.split('#');
    if (hash && path === pathname && event.button === 0 && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      window.location.hash = hash;
    }
  };

  const slide = (item: FaqEntry) =>
    principles.find((principle) => principle.faqId === item.id);

  return (
    <div className={styles.asker}>
      <button type="button" className={styles.bubble} onClick={bubble}>
        {bubbleText(pathname, active, principles, ask)}
      </button>
      <button
        type="button"
        className={styles.face}
        aria-label={ask.title}
        aria-expanded={open}
        aria-controls={titleId}
        onClick={toggle}
      >
        <Image src={face} alt="" width={58} height={58} />
      </button>
      <div
        ref={panel}
        id={titleId}
        className={styles.panel}
        role="dialog"
        aria-labelledby={`${titleId}-title`}
        tabIndex={-1}
        hidden={!open}
      >
        <div className={styles.head}>
          <Image src={face} alt="" width={32} height={32} />
          <b id={`${titleId}-title`}>{ask.title}</b>
          <button type="button" aria-label="Close" onClick={() => close(true)}>
            ×
          </button>
        </div>
        <div className={styles.body}>
          <div className={styles.chips}>
            {chips.map((item) => (
              <button key={item.id} type="button" className={styles.chip} onClick={() => faqAnswer(item)}>
                {item.question}
              </button>
            ))}
          </div>
          <form className={styles.row} onSubmit={submit}>
            <input
              type="text"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={ask.placeholder}
              aria-label={ask.placeholder}
              autoComplete="off"
              maxLength={300}
            />
            <button type="submit">{ask.submit}</button>
          </form>
          <div className={styles.answer} aria-live="polite">
            {answer?.kind === 'faq' && (
              <>
                <p>{answer.item.answer}</p>
                <small>
                  {ask.fromLabel}{' '}
                  {slide(answer.item) ? (
                    <a href={`/principles#${slide(answer.item)!.id}`} onClick={follow(`/principles#${slide(answer.item)!.id}`)}>
                      {answer.item.source}
                    </a>
                  ) : (
                    answer.item.source
                  )}
                </small>
              </>
            )}
            {answer?.kind === 'match' && (
              <>
                <p>{answer.match.snippet}</p>
                <small>
                  {ask.closestLabel}:{' '}
                  <a href={answer.match.record.url} onClick={follow(answer.match.record.url)}>
                    {answer.match.record.title}
                  </a>
                </small>
              </>
            )}
            {answer?.kind === 'none' && (
              <>
                <p>{ask.noAnswer}</p>
                <small>
                  <a href={`mailto:${email}`}>{email}</a>
                </small>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
