import type { ComponentProps } from "react";

export function Select({
  className = "",
  ...props
}: ComponentProps<"select">) {
  return (
    <select
      className={`h-10 rounded-lg border border-input bg-card px-3 text-sm text-card-foreground outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  );
}
