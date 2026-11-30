import type { ReactNode } from 'react';
import { openForm, type FormKind } from '../lib/forms';

/** A link that opens a form in the dialog; the href keeps it shareable and works without JS. */
export default function FormLink({
  kind,
  preset,
  className,
  children
}: {
  kind: FormKind;
  preset?: string;
  className?: string;
  children: ReactNode;
}) {
  const href =
    kind === 'apply' ? '#/basvur' + (preset ? '/' + preset : '') : '#/iletisim' + (preset ? '/' + preset : '');
  return (
    <a
      className={className}
      href={href}
      onClick={e => {
        e.preventDefault();
        openForm(kind, preset);
      }}
    >
      {children}
    </a>
  );
}
