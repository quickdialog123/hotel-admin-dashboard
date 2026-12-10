"use client"

import { useInfiniteQuery, useQuery } from "@tanstack/react-query"
import { useSession } from "next-auth/react"

import { conversationIdParamSchema } from "@/lib/api/conversation-schemas"
import { getConversation, getConversationMessages, getConversations } from "./conversations.api"
import { conversationKeys, type ConversationFilters } from "./conversations.keys"

export function useConversations(filters: ConversationFilters = {}) {
  const { data: session, status } = useSession()
  const userId = session?.user.userId ?? ""
  const hotelId = session?.user.hotelId ?? ""
  const query: ConversationFilters = {
    ...filters,
    search: filters.search?.trim(),
    limit: filters.limit ?? 20,
  }

  return useInfiniteQuery({
    queryKey: conversationKeys.list(userId, hotelId, query),
    queryFn: ({ pageParam, signal }) => getConversations({ ...query, cursor: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined,
    enabled: status === "authenticated" && Boolean(userId && hotelId),
  })
}

export function useConversation(id: string | null) {
  const { data: session, status } = useSession()
  const userId = session?.user.userId ?? ""
  const hotelId = session?.user.hotelId ?? ""
  const validId = conversationIdParamSchema.safeParse({ id }).success

  return useQuery({
    queryKey: conversationKeys.detail(userId, hotelId, id ?? ""),
    queryFn: ({ signal }) => getConversation(id ?? "", signal),
    enabled: status === "authenticated" && Boolean(userId && hotelId) && validId,
  })
}

export function useConversationMessages(id: string | null, limit = 20) {
  const { data: session, status } = useSession()
  const userId = session?.user.userId ?? ""
  const hotelId = session?.user.hotelId ?? ""
  const validId = conversationIdParamSchema.safeParse({ id }).success

  return useInfiniteQuery({
    queryKey: conversationKeys.messageHistory(userId, hotelId, id ?? "", limit),
    queryFn: ({ pageParam, signal }) => getConversationMessages(id ?? "", { limit, cursor: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined,
    enabled: status === "authenticated" && Boolean(userId && hotelId) && validId,
  })
}
