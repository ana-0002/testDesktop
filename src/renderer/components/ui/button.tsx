import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
  children: ReactNode;
}

export const Button = ({ variant = 'secondary', className = '', children, ...props }: ButtonProps) => (
  <button className={`button ${className}`.trim()} data-variant={variant} {...props}>
    {children}
  </button>
);
