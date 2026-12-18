import type { ButtonHTMLAttributes } from 'react';

export const Switch = ({
  checked,
  onCheckedChange,
  onClick,
  children,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> & {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    {...props}
    onClick={(event) => {
      onClick?.(event);
      onCheckedChange(!checked);
    }}
  >
    {children}
    <span aria-hidden="true">{checked ? 'مفعّل' : 'متوقف'}</span>
  </button>
);
