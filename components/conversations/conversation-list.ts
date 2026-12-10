import type {
  ConversationListResponse,
  ConversationResponse,
} from "@/lib/api/conversation-schemas"

export type ConversationFilter = "All" | "Unread" | "Open" | "Closed"

export function flattenConversationPages(
  pages: ConversationListResponse[]
): ConversationResponse[] {
  const seen = new Set<string>()

  return pages.flatMap((page) => page.items).filter((conversation) => {
    if (seen.has(conversation.id)) return false
    seen.add(conversation.id)
    return true
  })
}
