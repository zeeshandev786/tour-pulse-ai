import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '../../lib/cn.js';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'h-11 w-full rounded-[var(--radius-field)] border border-slate-300 bg-white px-3 text-[15px] text-text placeholder:text-text-secondary',
      'focus-visible:border-route focus-visible:outline-none',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';
