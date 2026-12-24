import type { ComponentProps } from "react";

export function Checkbox({
	className = "",
	...props
}: ComponentProps<"input">) {
	return (
		<input
			type="checkbox"
			className={`size-4 shrink-0 cursor-pointer rounded border-input accent-primary focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
			{...props}
		/>
	);
}
