import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

export type ToastVariant = "success" | "error"
export interface ToastState {
  message: string
  variant: ToastVariant
}

interface Props {
  toast: ToastState | null
  onDismiss: () => void
  durationMs?: number
}

/** A single fixed-position transient message. Success uses a polite status region;
 *  errors use an assertive alert. Auto-dismisses; the timer clears on change/unmount. */
export function Toast({ toast, onDismiss, durationMs = 2500 }: Props) {
  const onDismissRef = useRef(onDismiss)
  useEffect(() => {
    onDismissRef.current = onDismiss
  })

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => onDismissRef.current(), durationMs)
    return () => clearTimeout(timer)
  }, [toast, durationMs])

  if (!toast) return null
  const isError = toast.variant === "error"
  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={cn(
        "fixed bottom-4 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-md px-4 py-2 text-sm shadow-lg",
        isError ? "bg-destructive text-white" : "bg-foreground text-background",
      )}
    >
      {toast.message}
    </div>
  )
}
