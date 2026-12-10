import {
  Check,
  CheckCheck,
  CircleAlert,
  CircleHelp,
  Clock3,
  FileText,
  type LucideIcon,
} from "lucide-react"

import type {
  MessageResponse,
  MessageStatus,
} from "@/lib/api/conversation-schemas"
import { cn } from "@/lib/utils"
import { formatMessageTime } from "./message-history"

const deliveryStatus = {
  RECEIVED: { label: "Received", Icon: Check },
  PENDING: { label: "Pending", Icon: Clock3 },
  SENT: { label: "Sent", Icon: Check },
  DELIVERED: { label: "Delivered", Icon: CheckCheck },
  READ: { label: "Read", Icon: CheckCheck },
  FAILED: { label: "Failed", Icon: CircleAlert },
  UNKNOWN: { label: "Status unknown", Icon: CircleHelp },
} satisfies Record<MessageStatus, { label: string; Icon: LucideIcon }>

export function MessageBubble({ message }: { message: MessageResponse }) {
  const isOutgoing = message.direction === "OUTGOING"
  const status = isOutgoing ? deliveryStatus[message.status] : null

  const secondaryTextColor = isOutgoing
    ? "text-primary-foreground/70"
    : "text-muted-foreground"

  const content = message.content?.trim() ||
    (message.type === "TEMPLATE" ? "Template content unavailable" : "Message content unavailable")

  return (
    <div
      className={cn(
        "flex min-w-0",
        isOutgoing ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={cn(
          "w-fit max-w-[85%] min-w-0 rounded-2xl border px-3.5 py-2.5 shadow-sm xl:max-w-[70%]",
          isOutgoing
            ? "rounded-br-md border-primary bg-primary text-primary-foreground"
            : "rounded-bl-md bg-card text-card-foreground"
        )}
      >
        {message.type === "TEMPLATE" && (
          <p
            className={cn(
              "mb-1.5 flex items-center gap-1 text-xs font-medium",
              secondaryTextColor
            )}
          >
            <FileText className="size-3.5" aria-hidden />
            Template message
          </p>
        )}

        <p className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
          {content}
        </p>

        <div
          className={cn(
            "mt-1 flex items-center justify-end gap-1.5 text-[11px]",
            secondaryTextColor
          )}
        >
          <time dateTime={message.timestamp}>
            {formatMessageTime(message.timestamp)}
          </time>

          {status && (
            <span
              role="img"
              aria-label={status.label}
              title={status.label}
              className={cn(
                "inline-flex",
                message.status === "READ" && "text-sky-300",
                message.status === "FAILED" && "text-red-300"
              )}
            >
              <status.Icon className="size-3.5" aria-hidden />
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
