import type { HTMLAttributes, ReactNode } from 'react';

export const Card = ({ children, className = '', ...props }: HTMLAttributes<HTMLElement> & { children: ReactNode }) => (
  <section className={`card ${className}`.trim()} {...props}>{children}</section>
);
