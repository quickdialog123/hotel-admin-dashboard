"use client"

import { useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useSession } from "next-auth/react"

import { conversationKeys } from "./conversations.keys"
import {
  conversationEventSchema,
  createConversationsSocket,
  messageEventSchema,
  type ConversationEvent,
  type MessageEvent,
} from "./conversations.socket"

const isDevelopment = process.env.NODE_ENV === "development"

export function useConversationsSocket() {
  const queryClient = useQueryClient()
  const { data: session, status } = useSession()
  const accessToken = session?.accessToken
  const userId = session?.user.userId
  const hotelId = session?.user.hotelId

  useEffect(() => {
    if (status !== "authenticated" || !accessToken || !userId || !hotelId) return

    const socket = createConversationsSocket(accessToken)
    let active = true

    const onConnect = () => {
      if (active && isDevelopment) console.info("Conversations socket connected")
    }
    const onReady = () => {
      if (!active) return
      if (isDevelopment) console.info("Conversations socket ready")
      void queryClient.invalidateQueries({
        queryKey: conversationKeys.scope(userId, hotelId),
        refetchType: "active",
      })
    }
    const onDisconnect = (reason: string) => {
      if (active && isDevelopment) console.info("Conversations socket disconnected", reason)
    }
    const onConnectError = (error: Error) => {
      if (!active || !isDevelopment) return
      console.warn(
        "Conversations socket connection error",
        error.message === "UNAUTHORIZED" ? "authentication rejected" : "transport unavailable"
      )
    }

    const invalidateLists = () => {
      void queryClient.invalidateQueries({
        queryKey: conversationKeys.lists(userId, hotelId),
        refetchType: "active",
      })
    }
    const invalidateConversation = (conversationId: string, includeMessages: boolean) => {
      invalidateLists()
      void queryClient.invalidateQueries({
        queryKey: conversationKeys.detail(userId, hotelId, conversationId),
        refetchType: "active",
      })
      if (includeMessages) {
        void queryClient.invalidateQueries({
          queryKey: conversationKeys.messages(userId, hotelId, conversationId),
          refetchType: "active",
        })
      }
    }
    const onConversationCreated = (payload: ConversationEvent) => {
      if (!active || !conversationEventSchema.safeParse(payload).success) return
      invalidateLists()
    }
    const onConversationUpdated = (payload: ConversationEvent) => {
      if (!active || !conversationEventSchema.safeParse(payload).success) return
      invalidateConversation(payload.conversationId, false)
    }
    const onMessageEvent = (payload: MessageEvent) => {
      if (!active) return
      const parsed = messageEventSchema.safeParse(payload)
      if (!parsed.success) return
      invalidateConversation(parsed.data.conversationId, true)
    }

    socket.on("connect", onConnect)
    socket.on("ready", onReady)
    socket.on("disconnect", onDisconnect)
    socket.on("connect_error", onConnectError)
    socket.on("conversation.created", onConversationCreated)
    socket.on("conversation.updated", onConversationUpdated)
    socket.on("message.created", onMessageEvent)
    socket.on("message.updated", onMessageEvent)
    socket.connect()

    return () => {
      active = false
      socket.off("connect", onConnect)
      socket.off("ready", onReady)
      socket.off("disconnect", onDisconnect)
      socket.off("connect_error", onConnectError)
      socket.off("conversation.created", onConversationCreated)
      socket.off("conversation.updated", onConversationUpdated)
      socket.off("message.created", onMessageEvent)
      socket.off("message.updated", onMessageEvent)
      socket.disconnect()
    }
  }, [queryClient, status, accessToken, userId, hotelId])
}
