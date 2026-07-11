import type { ComponentType } from "react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

interface IconButtonProps {
  icon: ComponentType<{ className?: string }>
  /** Accessible name + tooltip text. */
  label: string
  onClick?: () => void
  disabled?: boolean
  variant?: "ghost" | "outline" | "default" | "destructive"
  className?: string
}

/** A compact icon action with an accessible label and a hover tooltip. */
export function IconButton({
  icon: Icon,
  label,
  onClick,
  disabled,
  variant = "ghost",
  className,
}: IconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant={variant}
          size="icon-sm"
          aria-label={label}
          onClick={onClick}
          disabled={disabled}
          className={className}
        >
          <Icon className="size-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
