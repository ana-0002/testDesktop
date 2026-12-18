import type { InputHTMLAttributes } from 'react';

export const Slider = ({
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) => (
  <input type="range" aria-label={label} {...props} />
);
