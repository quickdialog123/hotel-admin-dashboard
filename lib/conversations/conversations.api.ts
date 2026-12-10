import { apiClient } from "@/lib/api/client"
import {
  conversationIdParamSchema,
  conversationListResponseSchema,
  conversationResponseSchema,
  markConversationAsReadRequestSchema,
  markConversationAsReadResponseSchema,
  messageListResponseSchema,
  sendMessageRequestSchema,
  serializeListConversationsQuery,
  serializeListMessagesQuery,
  updateConversationRequestSchema,
  type ConversationListResponse,
  type ConversationResponse,
  type ListConversationsQuery,
  type ListMessagesQuery,
  type MarkConversationAsReadRequest,
  type MarkConversationAsReadResponse,
  type MessageListResponse,
  type SendMessageRequest,
  type UpdateConversationRequest,
} from "@/lib/api/conversation-schemas"

function conversationPath(id: string): string {
  const { id: conversationId } = conversationIdParamSchema.parse({ id })
  return `conversations/${encodeURIComponent(conversationId)}`
}

export async function getConversations(
  params: ListConversationsQuery = {},
  signal?: AbortSignal,
): Promise<ConversationListResponse> {
  const data: unknown = await apiClient.get("conversations", {
    searchParams: serializeListConversationsQuery(params),
    signal,
  }).json()
  return conversationListResponseSchema.parse(data)
}

export async function getConversation(
  id: string,
  signal?: AbortSignal,
): Promise<ConversationResponse> {
  const data: unknown = await apiClient.get(conversationPath(id), { signal }).json()
  return conversationResponseSchema.parse(data)
}

export async function getConversationMessages(
  id: string,
  params: ListMessagesQuery = {},
  signal?: AbortSignal,
): Promise<MessageListResponse> {
  const data: unknown = await apiClient.get(`${conversationPath(id)}/messages`, {
    searchParams: serializeListMessagesQuery(params),
    signal,
  }).json()
  return messageListResponseSchema.parse(data)
}

export async function markConversationAsRead(
  id: string,
  payload: MarkConversationAsReadRequest,
  signal?: AbortSignal,
): Promise<MarkConversationAsReadResponse> {
  const body = markConversationAsReadRequestSchema.parse(payload)
  const data: unknown = await apiClient.post(`${conversationPath(id)}/read`, {
    json: body,
    signal,
  }).json()
  return markConversationAsReadResponseSchema.parse(data)
}

export async function updateConversationStatus(
  id: string,
  payload: UpdateConversationRequest,
  signal?: AbortSignal,
): Promise<ConversationResponse> {
  const body = updateConversationRequestSchema.parse(payload)
  const data: unknown = await apiClient.patch(conversationPath(id), {
    json: body,
    signal,
  }).json()
  return conversationResponseSchema.parse(data)
}

export async function sendMessage(
  id: string,
  payload: SendMessageRequest,
  signal?: AbortSignal,
): Promise<void> {
  const body = sendMessageRequestSchema.parse(payload)

  await apiClient.post(`${conversationPath(id)}/messages`, {
    json: body,
    signal,
    retry: { limit: 0 },
  })
}
