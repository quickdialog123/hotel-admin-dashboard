import { UserRound } from "lucide-react"

import type { ConversationResponse } from "@/lib/api/conversation-schemas"
import { formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"

import { getConversationGuestDisplay } from "./guest-display"

type ConversationItemProps = {
  conversation: ConversationResponse
  selected: boolean
  onSelect: () => void
}

export function ConversationItem({
  conversation,
  selected,
  onSelect,
}: ConversationItemProps) {
  const { guest, lastMessage, lastMessageAt, unreadCount, status } = conversation
  const { name: guestName, initials: guestInitials, hasName } = getConversationGuestDisplay(guest)
  const timestamp = lastMessage?.timestamp ?? lastMessageAt
  const preview = lastMessage
    ? lastMessage.content?.trim() ||
      (lastMessage.type === "TEMPLATE" ? "Template message" : "Message content unavailable")
    : "No messages yet"

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "flex w-full min-w-0 items-start gap-3 border-b px-4 py-4 text-left transition-colors last:border-b-0 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        selected && "bg-muted"
      )}
    >
      <span
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground"
        aria-hidden
      >
        {guestInitials || <UserRound className="size-5" />}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-baseline justify-between gap-2">
          <span className="truncate text-sm font-semibold">{guestName}</span>

          {timestamp && (
            <time
              dateTime={timestamp}
              className="shrink-0 text-[11px] text-muted-foreground"
            >
              {formatDateTime(timestamp)}
            </time>
          )}
        </span>

        {hasName && (
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {guest.phoneNumber}
          </span>
        )}

        <span className="mt-1 flex min-w-0 items-center justify-between gap-2">
          <span className="min-w-0 truncate text-sm text-muted-foreground">
            {preview}
          </span>

          {unreadCount > 0 && (
            <span
              aria-label={`${unreadCount} unread messages`}
              className="flex min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-primary-foreground"
            >
              {unreadCount}
            </span>
          )}
        </span>

        {(guest.roomNumber !== null || status === "CLOSED") && (
          <span className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
            {guest.roomNumber !== null && <span>Room {guest.roomNumber}</span>}
            {status === "CLOSED" && (
              <span className="rounded-full bg-muted px-1.5 py-0.5">
                Closed
              </span>
            )}
          </span>
        )}
      </span>
    </button>
  )
}