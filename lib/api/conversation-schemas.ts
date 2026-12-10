import { z } from "zod"

const uuidSchema = z.uuid()
const dateTimeSchema = z.iso.datetime()
const countSchema = z.number().int().nonnegative()
const pageLimitSchema = z.number().int().min(1).max(100)

export const conversationStatusSchema = z.enum(["OPEN", "CLOSED"])
export const messageDirectionSchema = z.enum(["INCOMING", "OUTGOING"])
export const messageSourceSchema = z.enum(["GUEST", "STAFF", "CAMPAIGN"])
export const messageStatusSchema = z.enum([
  "RECEIVED",
  "PENDING",
  "SENT",
  "DELIVERED",
  "READ",
  "FAILED",
  "UNKNOWN",
])
export const messageTypeSchema = z.enum(["TEXT", "TEMPLATE"])
export const whatsAppAccountStatusSchema = z.enum([
  "CONNECTED",
  "NOT_CONNECTED",
  "UNVERIFIED",
])

export type ConversationStatus = z.infer<typeof conversationStatusSchema>
export type MessageDirection = z.infer<typeof messageDirectionSchema>
export type MessageSource = z.infer<typeof messageSourceSchema>
export type MessageStatus = z.infer<typeof messageStatusSchema>
export type MessageType = z.infer<typeof messageTypeSchema>
export type WhatsAppAccountStatus = z.infer<typeof whatsAppAccountStatusSchema>

const userSummarySchema = z.object({
  id: uuidSchema,
  fullName: z.string(),
})

const conversationGuestSchema = z.object({
  id: uuidSchema,
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  phoneNumber: z.string(),
  roomNumber: z.number().int().nullable(),
})

const whatsAppAccountSummarySchema = z.object({
  id: uuidSchema,
  displayPhoneNumber: z.string().nullable(),
  verifiedName: z.string().nullable(),
  status: whatsAppAccountStatusSchema,
})

export const messageResponseSchema = z.object({
  id: uuidSchema,
  conversationId: uuidSchema,
  whatsappId: z.string().nullable(),
  senderUserId: uuidSchema.nullable(),
  direction: messageDirectionSchema,
  source: messageSourceSchema,
  status: messageStatusSchema,
  type: messageTypeSchema,
  content: z.string().nullable(),
  metadata: z.unknown().refine((value) => value !== undefined),
  timestamp: dateTimeSchema,
  readAt: dateTimeSchema.nullable(),
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
  senderUser: userSummarySchema.nullable(),
})

export const conversationResponseSchema = z.object({
  id: uuidSchema,
  hotelId: uuidSchema,
  guestId: uuidSchema,
  whatsappAccountId: uuidSchema,
  userId: uuidSchema.nullable(),
  status: conversationStatusSchema,
  unreadCount: countSchema,
  lastMessageAt: dateTimeSchema.nullable(),
  lastIncomingAt: dateTimeSchema.nullable(),
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
  guest: conversationGuestSchema,
  user: userSummarySchema.nullable(),
  whatsappAccount: whatsAppAccountSummarySchema,
  lastMessage: messageResponseSchema.nullable(),
  windowExpiresAt: dateTimeSchema.nullable(),
  isWindowOpen: z.boolean(),
})

const cursorPageFields = z.object({
  nextCursor: uuidSchema.nullable(),
  hasMore: z.boolean(),
})

export const conversationListResponseSchema = cursorPageFields.extend({
  items: z.array(conversationResponseSchema),
})

export const messageListResponseSchema = cursorPageFields.extend({
  items: z.array(messageResponseSchema),
})

export const conversationIdParamSchema = z.object({
  id: uuidSchema,
})

export const listConversationsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: conversationStatusSchema.optional(),
  unreadOnly: z.boolean().optional(),
  cursor: uuidSchema.optional(),
  limit: pageLimitSchema.optional(),
})

export const listMessagesQuerySchema = z.object({
  cursor: uuidSchema.optional(),
  limit: pageLimitSchema.optional(),
})

export const createConversationRequestSchema = z.object({
  guestId: uuidSchema,
})

export const markConversationAsReadRequestSchema = z.object({
  lastReadMessageId: uuidSchema,
})

export const sendMessageRequestSchema = z.object({
  type: z.literal("TEXT"),
  content: z.string().trim()
    .min(1, "Enter a message")
    .max(4096, "Message must be 4096 characters or fewer"),
  idempotencyKey: uuidSchema,
})

export const updateConversationRequestSchema = z.object({
  status: conversationStatusSchema,
})

export const markConversationAsReadResponseSchema = z.object({
  conversationId: uuidSchema,
  unreadCount: countSchema,
  markedAsRead: countSchema,
})

export type MessageResponse = z.infer<typeof messageResponseSchema>
export type ConversationResponse = z.infer<typeof conversationResponseSchema>
export type ConversationListResponse = z.infer<typeof conversationListResponseSchema>
export type MessageListResponse = z.infer<typeof messageListResponseSchema>
export type ConversationIdParam = z.infer<typeof conversationIdParamSchema>
export type ListConversationsQuery = z.infer<typeof listConversationsQuerySchema>
export type ListMessagesQuery = z.infer<typeof listMessagesQuerySchema>
export type CreateConversationRequest = z.infer<typeof createConversationRequestSchema>
export type MarkConversationAsReadRequest = z.infer<typeof markConversationAsReadRequestSchema>
export type MarkConversationAsReadResponse = z.infer<typeof markConversationAsReadResponseSchema>
export type SendMessageRequest = z.infer<typeof sendMessageRequestSchema>
export type UpdateConversationRequest = z.infer<typeof updateConversationRequestSchema>

/** Produce the string values accepted by the existing API client's searchParams. */
export function serializeListConversationsQuery(query: ListConversationsQuery): Record<string, string> {
  const { search, status, unreadOnly, cursor, limit } = listConversationsQuerySchema.parse(query)
  return {
    ...(search ? { search } : {}),
    ...(status ? { status } : {}),
    ...(unreadOnly !== undefined ? { unreadOnly: String(unreadOnly) } : {}),
    ...(cursor ? { cursor } : {}),
    ...(limit !== undefined ? { limit: String(limit) } : {}),
  }
}

export function serializeListMessagesQuery(query: ListMessagesQuery): Record<string, string> {
  const { cursor, limit } = listMessagesQuerySchema.parse(query)
  return {
    ...(cursor ? { cursor } : {}),
    ...(limit !== undefined ? { limit: String(limit) } : {}),
  }
}
