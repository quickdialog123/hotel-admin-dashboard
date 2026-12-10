"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"

import { cn } from "@/lib/utils"
import { useConversationsSocket } from "@/lib/conversations/use-conversations-socket"
import type { ReadAttempt } from "@/lib/conversations/use-conversation-read"
import type { SendAttempt } from "@/lib/conversations/use-conversation-send"
import { ChatPanel } from "./chat-panel"
import { ConversationSidebar } from "./conversation-sidebar"

export function ConversationsInbox() {
  useConversationsSocket()
  const { data: session, status } = useSession()
  const scope = status === "authenticated"
    ? `${session?.user.userId ?? ""}:${session?.user.hotelId ?? ""}`
    : status

  return <InboxContent key={scope} />
}

function InboxContent() {
  const [selectedConversationId, setSelectedConversationId] =
    useState<string | null>(null)
  const [mobileChatOpen, setMobileChatOpen] = useState(false)
  const [readAttempts, setReadAttempts] = useState(() => new Map<string, ReadAttempt>())
  const [sendAttempts, setSendAttempts] = useState(() => new Map<string, SendAttempt>())

  function selectConversation(id: string) {
    setSelectedConversationId(id)
    setMobileChatOpen(true)
  }

  return (
    <section
      aria-label="Conversations inbox"
      className="flex h-[calc(100dvh-7.75rem)] min-h-[420px] min-w-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-sm md:flex-row"
    >
      <div
        className={cn(
          "min-h-0 min-w-0 flex-1 md:h-full md:flex-none",
          mobileChatOpen ? "hidden md:flex" : "flex"
        )}
      >
        <ConversationSidebar
          selectedConversationId={selectedConversationId}
          onSelectConversation={selectConversation}
          mobileChatOpen={mobileChatOpen}
        />
      </div>

      <div
        className={cn(
          "min-h-0 min-w-0 flex-1 md:flex",
          mobileChatOpen ? "flex" : "hidden"
        )}
      >
        <ChatPanel
          key={selectedConversationId ?? "empty"}
          selectedConversationId={selectedConversationId}
          mobileChatOpen={mobileChatOpen}
          readAttempts={readAttempts}
          setReadAttempts={setReadAttempts}
          sendAttempts={sendAttempts}
          setSendAttempts={setSendAttempts}
          onBack={() => setMobileChatOpen(false)}
        />
      </div>
    </section>
  )
}
