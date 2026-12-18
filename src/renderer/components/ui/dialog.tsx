import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from './button';

export const Dialog = ({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) => {
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    return () => previous?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <section
      ref={dialogRef}
      className="ui-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ui-dialog-title"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      <h2 id="ui-dialog-title">{title}</h2>
      {children}
      <Button type="button" onClick={onClose}>إغلاق</Button>
    </section>
  );
};
