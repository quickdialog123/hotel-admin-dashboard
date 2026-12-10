"use client"

import {
  useMemo,
  type Dispatch,
  type SetStateAction,
} from "react"
import { useIsMutating, useQueryClient } from "@tanstack/react-query"

import {
  sendMessageRequestSchema,
  type ConversationResponse,
} from "@/lib/api/conversation-schemas"

import { conversationMutationKeys } from "./conversations.keys"
import { useSendMessage } from "./conversations.mutation"
import { getConversationErrorMessage } from "./conversations.errors"

export type SendAttempt = {
  content: string
  idempotencyKey: string
  error?: string
}

type UseConversationSendOptions = {
  userId: string
  hotelId: string
  isAuthenticated: boolean
  conversation: ConversationResponse | null
  selectedConversationId: string | null
  hasAccessError: boolean
  sendAttempts: Map<string, SendAttempt>
  setSendAttempts: Dispatch<SetStateAction<Map<string, SendAttempt>>>
}

export function useConversationSend({
  userId,
  hotelId,
  isAuthenticated,
  conversation,
  selectedConversationId,
  hasAccessError,
  sendAttempts,
  setSendAttempts,
}: UseConversationSendOptions) {
  const queryClient = useQueryClient()

  const sendKey = useMemo(
    () =>
      conversationMutationKeys.send(
        userId,
        hotelId,
        selectedConversationId ?? ""
      ),
    [userId, hotelId, selectedConversationId]
  )

  const sendMutation = useSendMessage(selectedConversationId)

  const pendingSendCount = useIsMutating({
    mutationKey: sendKey,
    exact: true,
  })

  const conversationId = conversation?.id

  const sendAttempt = conversationId
    ? sendAttempts.get(conversationId)
    : undefined

  const canSend =
    isAuthenticated &&
    Boolean(userId && hotelId) &&
    conversationId === selectedConversationId &&
    conversation?.status === "OPEN" &&
    conversation.whatsappAccount.status === "CONNECTED" &&
    conversation.isWindowOpen &&
    conversation.windowExpiresAt !== null &&
    !hasAccessError &&
    pendingSendCount === 0

  async function sendTextMessage(content: string) {
    if (
      !canSend ||
      !conversation ||
      conversation.id !== selectedConversationId ||
      !conversation.windowExpiresAt ||
      !(Date.parse(conversation.windowExpiresAt) > Date.now()) ||
      queryClient.isMutating({
        mutationKey: sendKey,
        exact: true,
      }) > 0
    ) {
      throw new Error(
        "Replies are unavailable for this conversation right now."
      )
    }

    const normalizedContent =
      sendMessageRequestSchema.shape.content.parse(content)

    const previousAttempt = sendAttempts.get(conversation.id)

    const attempt: SendAttempt =
      previousAttempt?.content === normalizedContent
        ? {
            ...previousAttempt,
            error: undefined,
          }
        : {
            content: normalizedContent,
            idempotencyKey: crypto.randomUUID(),
          }

    const id = conversation.id

    setSendAttempts((previous) =>
      new Map(previous).set(id, attempt)
    )

    try {
      await sendMutation.mutateAsync({
        id,
        payload: {
          type: "TEXT",
          content: attempt.content,
          idempotencyKey: attempt.idempotencyKey,
        },
      })

      setSendAttempts((previous) => {
        if (
          previous.get(id)?.idempotencyKey !== attempt.idempotencyKey
        ) {
          return previous
        }

        const next = new Map(previous)
        next.delete(id)

        return next
      })
    } catch (error) {
      setSendAttempts((previous) => {
        if (
          previous.get(id)?.idempotencyKey !== attempt.idempotencyKey
        ) {
          return previous
        }

        return new Map(previous).set(id, {
          ...attempt,
          error: getConversationErrorMessage(
            error,
            "Could not send the message. Please try again."
          ),
        })
      })

      throw error
    }
  }

  function handleDraftChange() {
    if (!conversationId) return

    setSendAttempts((previous) => {
      const attempt = previous.get(conversationId)

      if (!attempt?.error) return previous

      return new Map(previous).set(conversationId, {
        ...attempt,
        error: undefined,
      })
    })
  }

  return {
    canSend,
    sendAttempt,
    sendTextMessage,
    handleDraftChange,
  }
}