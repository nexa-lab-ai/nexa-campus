import { useEffect, useRef, useState } from 'react';
import ApplyForm from './ApplyForm';
import ContactForm from './ContactForm';
import type { FormKind, Topic } from '../lib/forms';
import { PROGRAM } from '../content/program';

type Open = { kind: FormKind; preset?: string } | null;

/** Site-wide dialog: any button can open the application or contact form in place via openForm(). */
export default function FormModal() {
  const [open, setOpen] = useState<Open>(null);
  const box = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const on = (e: Event) => {
      back.current = document.activeElement as HTMLElement;
      setOpen((e as CustomEvent).detail);
    };
    window.addEventListener('nexa:form', on);
    return () => window.removeEventListener('nexa:form', on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', key);
    setTimeout(
      () => box.current?.querySelector<HTMLElement>('input:not([type=radio]):not(.hp), textarea, button')?.focus(),
      30
    );
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', key);
    };
  }, [open]);

  function close() {
    setOpen(null);
    back.current?.focus?.();
  }

  if (!open) return null;
  const apply = open.kind === 'apply';
  return (
    <div className="modal" onMouseDown={e => e.target === e.currentTarget && close()}>
      <div ref={box} className="modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header className="modal-head">
          <div>
            <span className="kicker">{apply ? 'Başvuru' : 'İletişim'}</span>
            <h2 id="modal-title">{apply ? PROGRAM.title : 'Bize yaz'}</h2>
          </div>
          <button type="button" className="modal-close" onClick={close} aria-label="Kapat">
            ×
          </button>
        </header>
        {apply ? (
          <ApplyForm initial={open.preset === 'stajyer' ? 'stajyer' : 'fellow'} onClose={close} />
        ) : (
          <ContactForm initial={(open.preset as Topic) || 'proje'} onClose={close} />
        )}
      </div>
    </div>
  );
}
