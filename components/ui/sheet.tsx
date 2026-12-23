"use client";

import * as Dialog from "@radix-ui/react-dialog";
import type { ComponentProps } from "react";
import { X } from "lucide-react";

export const Sheet = Dialog.Root;
export const SheetTrigger = Dialog.Trigger;
export const SheetClose = Dialog.Close;
export const SheetTitle = Dialog.Title;
export const SheetDescription = Dialog.Description;

export function SheetContent({
  children,
  className = "",
  ...props
}: ComponentProps<typeof Dialog.Content>) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[1px] data-[state=closed]:animate-out data-[state=open]:animate-in" />
      <Dialog.Content
        className={`fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-[560px] flex-col border-l border-[#e7ebe8] bg-white shadow-2xl outline-none ${className}`}
        {...props}
      >
        {children}
        <Dialog.Close
          aria-label="Close details"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full text-[#68736d] transition hover:bg-[#f1f5f1] hover:text-[#1d2925]"
        >
          <X size={18} />
        </Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
