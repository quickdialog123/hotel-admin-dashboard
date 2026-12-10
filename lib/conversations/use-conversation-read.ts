"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  type Dispatch,
  type SetStateAction,
  type RefObject,
} from "react"
import { useIsMutating, useQueryClient } from "@tanstack/react-query"

import { conversationMutationKeys } from "./conversations.keys"
import { useMarkConversationAsRead } from "./conversations.mutation"

export type ReadAttempt = {
  messageId: string
  failed: boolean
}

type UseConversationReadOptions = {
  userId: string
  hotelId: string
  isAuthenticated: boolean
  conversationId: string | undefined
  selectedConversationId: string | null
  latestMessageId: string | null
  unreadCount: number
  historyLoaded: boolean
  hasAccessError: boolean
  mobileChatOpen: boolean
  chatRef: RefObject<HTMLElement | null>
  readAttempts: Map<string, ReadAttempt>
  setReadAttempts: Dispatch<SetStateAction<Map<string, ReadAttempt>>>
}

export function useConversationRead({
  userId,
  hotelId,
  isAuthenticated,
  conversationId,
  selectedConversationId,
  latestMessageId,
  unreadCount,
  historyLoaded,
  hasAccessError,
  mobileChatOpen,
  chatRef,
  readAttempts,
  setReadAttempts,
}: UseConversationReadOptions) {
  const queryClient = useQueryClient()

  const readKey = useMemo(
    () =>
      conversationMutationKeys.read(
        userId,
        hotelId,
        selectedConversationId ?? ""
      ),
    [userId, hotelId, selectedConversationId]
  )

  const { mutateAsync: markRead } =
    useMarkConversationAsRead(selectedConversationId)

  const pendingReadCount = useIsMutating({
    mutationKey: readKey,
    exact: true,
  })

  const readAttempt = conversationId
    ? readAttempts.get(conversationId)
    : undefined

  const canRetryRead =
    isAuthenticated &&
    Boolean(userId && hotelId) &&
    conversationId === selectedConversationId &&
    historyLoaded &&
    readAttempt?.messageId === latestMessageId &&
    readAttempt.failed &&
    unreadCount > 0 &&
    !hasAccessError &&
    pendingReadCount === 0

  const markIfVisible = useCallback((retry: boolean) => {
    if (
      !isAuthenticated ||
      !userId ||
      !hotelId ||
      !conversationId ||
      conversationId !== selectedConversationId ||
      unreadCount === 0 ||
      !historyLoaded ||
      !latestMessageId ||
      hasAccessError ||
      pendingReadCount > 0 ||
      queryClient.isMutating({
        mutationKey: readKey,
        exact: true,
      }) > 0 ||
      document.visibilityState !== "visible" ||
      (!mobileChatOpen &&
        !window.matchMedia("(min-width: 768px)").matches) ||
      !chatRef.current?.getClientRects().length
    ) {
      return
    }

    const attempt = readAttempts.get(conversationId)

    if (
      retry
        ? attempt?.messageId !== latestMessageId || !attempt.failed
        : attempt?.messageId === latestMessageId
    ) {
      return
    }

    setReadAttempts((previous) =>
      new Map(previous).set(conversationId, {
        messageId: latestMessageId,
        failed: false,
      })
    )

    void markRead({
      id: conversationId,
      payload: {
        lastReadMessageId: latestMessageId,
      },
    }).catch(() => {
      setReadAttempts((previous) => {
        const current = previous.get(conversationId)

        if (current?.messageId !== latestMessageId) {
          return previous
        }

        return new Map(previous).set(conversationId, {
          messageId: latestMessageId,
          failed: true,
        })
      })
    })
  }, [
    isAuthenticated,
    userId,
    hotelId,
    conversationId,
    selectedConversationId,
    unreadCount,
    historyLoaded,
    latestMessageId,
    hasAccessError,
    pendingReadCount,
    queryClient,
    readKey,
    mobileChatOpen,
    chatRef,
    readAttempts,
    setReadAttempts,
    markRead,
  ])

  useEffect(() => {
    const tryAutomaticRead = () => markIfVisible(false)

    tryAutomaticRead()

    window.addEventListener("resize", tryAutomaticRead)
    document.addEventListener("visibilitychange", tryAutomaticRead)

    return () => {
      window.removeEventListener("resize", tryAutomaticRead)
      document.removeEventListener("visibilitychange", tryAutomaticRead)
    }
  }, [markIfVisible])

  return {
    canRetryRead,
    retryRead: () => markIfVisible(true),
  }
}