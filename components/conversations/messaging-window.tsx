"use client"

import { useEffect, useState } from "react"
import { Clock3, Info, TriangleAlert } from "lucide-react"

import type { ConversationResponse } from "@/lib/api/conversation-schemas"

type MessagingWindowProps = {
  conversation: ConversationResponse
}

export function MessagingWindow({ conversation }: MessagingWindowProps) {
  const [nowMs, setNowMs] = useState(() => Date.now())
  const expiresAtMs = conversation.windowExpiresAt
    ? Date.parse(conversation.windowExpiresAt)
    : null

  useEffect(() => {
    if (!conversation.isWindowOpen || expiresAtMs === null || expiresAtMs <= Date.now()) return

    const timer = window.setInterval(() => {
      const now = Date.now()
      setNowMs(now)
      if (now >= expiresAtMs) window.clearInterval(timer)
    }, 1000)

    return () => window.clearInterval(timer)
  }, [conversation.isWindowOpen, expiresAtMs])

  const isActive = conversation.isWindowOpen &&
    expiresAtMs !== null && expiresAtMs > nowMs
  const isClosed = conversation.status === "CLOSED"

  if (isActive) {
    const totalMinutes = Math.ceil((expiresAtMs - nowMs) / 60_000)
    const hours = Math.floor(totalMinutes / 60)
    const remainingMinutes = totalMinutes % 60

    return (
      <div
        className="flex items-start gap-2 border-b bg-card px-4 py-2 text-xs text-muted-foreground"
        aria-live="polite"
      >
        <Clock3 className="mt-0.5 size-3.5 shrink-0 text-foreground" aria-hidden />
        <p>
          <span className="font-medium text-foreground">Messaging window active.</span>{" "}
          {hours}h {remainingMinutes}m remaining.
          {isClosed && " Reopen this conversation to reply."}
        </p>
      </div>
    )
  }

  const isExpired = expiresAtMs !== null && expiresAtMs <= nowMs

  return (
    <div
      className="flex items-start gap-2 border-b border-destructive/20 bg-destructive/5 px-4 py-2 text-xs text-foreground"
      role="status"
    >
      {isExpired ? (
        <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-destructive" aria-hidden />
      ) : (
        <Info className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      )}
      <p>
        {isExpired
          ? "The 24-hour messaging window has expired."
          : "No active messaging window is available."}
        {" Normal replies are disabled. Use Campaigns to contact this guest with an approved template."}
      </p>
    </div>
  )
}
