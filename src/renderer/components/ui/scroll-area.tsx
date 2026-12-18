import type { HTMLAttributes } from 'react';

export const ScrollArea = ({
  label,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { label: string }) => (
  <div className="scroll-area" role="region" aria-label={label} tabIndex={0} {...props}>
    {children}
  </div>
);
