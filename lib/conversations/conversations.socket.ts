import { io, type Socket } from "socket.io-client"
import { z } from "zod"

import { clientEnv } from "@/lib/env/client"

export const conversationEventSchema = z.object({
  conversationId: z.uuid(),
})

export const messageEventSchema = conversationEventSchema.extend({
  message: z.object({
    id: z.uuid(),
    conversationId: z.uuid(),
  }),
}).refine(({ conversationId, message }) => conversationId === message.conversationId, {
  path: ["message", "conversationId"],
})

export type ConversationEvent = z.infer<typeof conversationEventSchema>
export type MessageEvent = z.infer<typeof messageEventSchema>

type ServerEvents = {
  ready: () => void
  "conversation.created": (payload: ConversationEvent) => void
  "conversation.updated": (payload: ConversationEvent) => void
  "message.created": (payload: MessageEvent) => void
  "message.updated": (payload: MessageEvent) => void
}

type ClientEvents = Record<never, never>

export type ConversationsSocket = Socket<ServerEvents, ClientEvents>

export function createConversationsSocket(accessToken: string): ConversationsSocket {
  return io(
    new URL(clientEnv.NEXT_PUBLIC_API_BASE_URL).origin,
    {
      path: "/socket.io",
      transports: ["websocket"],
      auth: { token: accessToken },
      autoConnect: false,
      forceNew: true,
    }
  )
}
