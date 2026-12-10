import type { ConversationResponse } from "@/lib/api/conversation-schemas"
import { initials } from "@/lib/format"

export function getConversationGuestDisplay(guest: ConversationResponse["guest"]) {
  const name = [guest.firstName?.trim(), guest.lastName?.trim()].filter(Boolean).join(" ")

  return {
    name: name || guest.phoneNumber,
    initials: name ? initials(name) : null,
    hasName: Boolean(name),
  }
}
