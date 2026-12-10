"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useSession } from "next-auth/react"

import type {
  MarkConversationAsReadRequest,
  SendMessageRequest,
  UpdateConversationRequest,
} from "@/lib/api/conversation-schemas"
import { markConversationAsRead, sendMessage, updateConversationStatus } from "./conversations.api"
import { conversationKeys, conversationMutationKeys } from "./conversations.keys"

export function useMarkConversationAsRead(conversationId: string | null) {
  const { data: session } = useSession()
  const userId = session?.user.userId ?? ""
  const hotelId = session?.user.hotelId ?? ""
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: conversationMutationKeys.read(userId, hotelId, conversationId ?? ""),
    mutationFn: ({ id, payload }: { id: string; payload: MarkConversationAsReadRequest }) =>
      markConversationAsRead(id, payload),
    onMutate: () => ({ userId, hotelId }),
    onSuccess: async ({ conversationId }, _variables, scope) => {
      if (!scope?.userId || !scope.hotelId) return
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: conversationKeys.lists(scope.userId, scope.hotelId) }),
        queryClient.invalidateQueries({ queryKey: conversationKeys.detail(scope.userId, scope.hotelId, conversationId) }),
        queryClient.invalidateQueries({ queryKey: conversationKeys.messages(scope.userId, scope.hotelId, conversationId) }),
      ])
    },
  })
}

export function useUpdateConversationStatus(conversationId: string | null) {
  const { data: session } = useSession()
  const userId = session?.user.userId ?? ""
  const hotelId = session?.user.hotelId ?? ""
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: conversationMutationKeys.status(userId, hotelId, conversationId ?? ""),
    mutationFn: ({ id, payload }: { id: string; payload: UpdateConversationRequest }) =>
      updateConversationStatus(id, payload),
    onMutate: () => ({ userId, hotelId }),
    onSuccess: async (conversation, _variables, scope) => {
      if (!scope?.userId || !scope.hotelId) return
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: conversationKeys.detail(scope.userId, scope.hotelId, conversation.id) }),
        queryClient.invalidateQueries({ queryKey: conversationKeys.lists(scope.userId, scope.hotelId) }),
      ])
    },
  })
}

export function useSendMessage(conversationId: string | null) {
  const { data: session } = useSession()
  const userId = session?.user.userId ?? ""
  const hotelId = session?.user.hotelId ?? ""
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: conversationMutationKeys.send(userId, hotelId, conversationId ?? ""),
    mutationFn: ({ id, payload }: { id: string; payload: SendMessageRequest }) =>
      sendMessage(id, payload),
    retry: false,
    onMutate: () => ({ userId, hotelId }),
    onSettled: (_data, _error, { id }, scope) => {
      if (!scope?.userId || !scope.hotelId) return
      // A failed HTTP request may still have persisted a FAILED message.
      void Promise.allSettled([
        queryClient.invalidateQueries({ queryKey: conversationKeys.lists(scope.userId, scope.hotelId) }),
        queryClient.invalidateQueries({ queryKey: conversationKeys.detail(scope.userId, scope.hotelId, id) }),
        queryClient.invalidateQueries({ queryKey: conversationKeys.messages(scope.userId, scope.hotelId, id) }),
      ])
    },
  })
}
