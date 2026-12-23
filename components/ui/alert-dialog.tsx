"use client";

import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import type { ComponentProps } from "react";

export const AlertDialog = AlertDialogPrimitive.Root;
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger;

export function AlertDialogContent({
  className = "",
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Content>) {
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-black/40 backdrop-blur-[1px]" />
      <AlertDialogPrimitive.Content
        className={`fixed left-1/2 top-1/2 z-[81] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#e7ebe8] bg-white p-6 shadow-2xl outline-none ${className}`}
        {...props}
      />
    </AlertDialogPrimitive.Portal>
  );
}

export function AlertDialogTitle({
  className = "",
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      className={`text-lg font-semibold text-[#1d2925] ${className}`}
      {...props}
    />
  );
}

export function AlertDialogDescription({
  className = "",
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      className={`mt-2 text-sm leading-6 text-[#68736d] ${className}`}
      {...props}
    />
  );
}

export function AlertDialogCancel({
  className = "",
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Cancel>) {
  return (
    <AlertDialogPrimitive.Cancel
      className={`inline-flex h-10 items-center justify-center rounded-lg border border-[#dce6de] px-4 text-sm font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5] ${className}`}
      {...props}
    />
  );
}

export function AlertDialogAction({
  className = "",
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Action>) {
  return (
    <AlertDialogPrimitive.Action
      className={`inline-flex h-10 items-center justify-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white transition hover:bg-red-800 ${className}`}
      {...props}
    />
  );
}
