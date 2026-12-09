import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          "flex h-9 w-full rounded-md border border-[#EAEAEA] bg-white px-3 py-1.5 text-sm text-[#171717] placeholder:text-[#737373]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/25 focus-visible:border-[#176B52] disabled:cursor-not-allowed disabled:bg-[#F7F8F7] disabled:opacity-60",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          "flex min-h-[84px] w-full rounded-md border border-[#EAEAEA] bg-white px-3 py-2 text-sm text-[#171717] placeholder:text-[#737373]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/25 focus-visible:border-[#176B52] disabled:cursor-not-allowed disabled:bg-[#F7F8F7]",
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          "flex h-9 w-full rounded-md border border-[#EAEAEA] bg-white px-3 py-1.5 text-sm text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/25 focus-visible:border-[#176B52] disabled:cursor-not-allowed disabled:bg-[#F7F8F7]",
          className
        )}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = "Select";

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn("block text-xs font-medium text-[#171717] mb-1.5", className)}
    {...props}
  />
));
Label.displayName = "Label";
