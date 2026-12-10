import { ArrowLeft, RotateCcw, UserRound, X } from "lucide-react"

import { StatusPill } from "@/components/app/status-pill"
import { Button } from "@/components/ui/button"
import type { ConversationResponse } from "@/lib/api/conversation-schemas"

import { getConversationGuestDisplay } from "./guest-display"

type ChatHeaderProps = {
  conversation: ConversationResponse
  onBack: () => void
  onToggleStatus: () => void
  statusPending: boolean
  pendingStatus: ConversationResponse["status"] | null
}

export function ChatHeader({
  conversation,
  onBack,
  onToggleStatus,
  statusPending,
  pendingStatus,
}: ChatHeaderProps) {
  const { guest, status } = conversation
  const { name: guestName, initials: guestInitials, hasName } = getConversationGuestDisplay(guest)
  const isOpen = status === "OPEN"
  const isClosingAction = statusPending && pendingStatus
    ? pendingStatus === "CLOSED"
    : isOpen
  const actionLabel = isClosingAction ? "Close" : "Reopen"
  const pendingLabel = isClosingAction ? "Closing" : "Reopening"

  return (
    <header className="flex min-w-0 shrink-0 items-center gap-3 border-b bg-card px-4 py-3">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Back to conversations"
        onClick={onBack}
        className="md:hidden"
      >
        <ArrowLeft className="size-4" />
      </Button>

      <span
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground"
        aria-hidden
      >
        {guestInitials || <UserRound className="size-5" />}
      </span>

      <div className="min-w-0 flex-1">
        <h2 className="truncate text-sm font-semibold">{guestName}</h2>
        {(hasName || guest.roomNumber !== null) && (
          <p className="truncate text-xs text-muted-foreground">
            {hasName && guest.phoneNumber}
            {hasName && guest.roomNumber !== null && " | "}
            {guest.roomNumber !== null && `Room ${guest.roomNumber}`}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <StatusPill tone={isOpen ? "progress" : "neutral"}>
          {isOpen ? "Open" : "Closed"}
        </StatusPill>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={statusPending}
          onClick={onToggleStatus}
          aria-label={`${statusPending ? pendingLabel : actionLabel} conversation`}
          className="h-8 gap-1.5"
        >
          {isClosingAction ? <X className="size-3.5" /> : <RotateCcw className="size-3.5" />}
          <span className="hidden sm:inline">
            {statusPending ? `${pendingLabel}...` : actionLabel}
          </span>
        </Button>
      </div>
    </header>
  )
}
