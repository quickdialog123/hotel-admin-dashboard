import type { ListConversationsQuery } from "@/lib/api/conversation-schemas"

export type ConversationFilters = Omit<ListConversationsQuery, "cursor">

export const conversationKeys = {
  all: ["conversations"] as const,
  scope: (userId: string, hotelId: string) =>
    [...conversationKeys.all, userId, hotelId] as const,
  lists: (userId: string, hotelId: string) =>
    [...conversationKeys.scope(userId, hotelId), "lists"] as const,
  list: (userId: string, hotelId: string, filters: ConversationFilters) =>
    [...conversationKeys.lists(userId, hotelId), {
      search: filters.search ?? "",
      status: filters.status ?? null,
      unreadOnly: filters.unreadOnly ?? false,
      limit: filters.limit ?? 20,
    }] as const,
  details: (userId: string, hotelId: string) =>
    [...conversationKeys.scope(userId, hotelId), "details"] as const,
  detail: (userId: string, hotelId: string, id: string) =>
    [...conversationKeys.details(userId, hotelId), id] as const,
  messages: (userId: string, hotelId: string, id: string) =>
    [...conversationKeys.scope(userId, hotelId), "messages", id] as const,
  messageHistory: (userId: string, hotelId: string, id: string, limit: number) =>
    [...conversationKeys.messages(userId, hotelId, id), limit] as const,
}

export const conversationMutationKeys = {
  read: (userId: string, hotelId: string, id: string) =>
    ["conversation-mutations", userId, hotelId, "read", id] as const,
  status: (userId: string, hotelId: string, id: string) =>
    ["conversation-mutations", userId, hotelId, "status", id] as const,
  send: (userId: string, hotelId: string, id: string) =>
    ["conversation-mutations", userId, hotelId, "send", id] as const,
}
