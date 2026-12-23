import type { ComponentProps } from "react";

export function Select({
  className = "",
  ...props
}: ComponentProps<"select">) {
  return (
    <select
      className={`h-10 rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm text-[#46544c] outline-none transition focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15 ${className}`}
      {...props}
    />
  );
}
