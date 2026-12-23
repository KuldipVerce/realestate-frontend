import type { HTMLAttributes } from "react";

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "secondary" | "destructive" | "outline";
};

const variants = {
  default: "bg-[#214f40] text-white",
  secondary: "bg-[#eaf1eb] text-[#315d4c]",
  destructive: "bg-red-100 text-red-800",
  outline: "border border-[#dce6de] text-[#536159]",
};

export function Badge({
  className = "",
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
