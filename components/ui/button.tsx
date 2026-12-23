import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm";
};

const variants = {
  default: "bg-[#214f40] text-white hover:bg-[#193d32]",
  outline:
    "border border-[#dfe5e0] bg-white text-[#315d4c] hover:bg-[#f4f8f5]",
  ghost: "text-[#315d4c] hover:bg-[#f1f5f1]",
};

const sizes = {
  default: "h-10 px-4 text-sm",
  sm: "h-9 px-3 text-xs",
};

export function Button({
  className = "",
  variant = "default",
  size = "default",
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#668b72] ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}
