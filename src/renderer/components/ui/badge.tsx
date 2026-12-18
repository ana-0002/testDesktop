import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeStatus = 'neutral' | 'success' | 'warning' | 'error';

const statusLabels: Record<BadgeStatus, string> = {
  neutral: 'معلومة',
  success: 'نجاح',
  warning: 'تحذير',
  error: 'خطأ',
};

export const Badge = ({
  status = 'neutral',
  children,
  className = '',
  ...props
}: HTMLAttributes<HTMLSpanElement> & { status?: BadgeStatus; children: ReactNode }) => (
  <span className={`badge ${className}`.trim()} data-status={status} role="status" {...props}>
    <span aria-hidden="true">{status === 'success' ? '✓' : status === 'warning' ? '!' : status === 'error' ? '×' : 'i'}</span>
    <span>{statusLabels[status]}: {children}</span>
  </span>
);
