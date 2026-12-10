import { z } from "zod"
import { sendMessageRequestSchema } from "@/lib/api/conversation-schemas"

export const messageSchema = z.object({
  text: sendMessageRequestSchema.shape.content,
})

export function validateMessage(values: { text: string }): { text?: string } {
  const result = messageSchema.safeParse(values)
  return result.success ? {} : { text: result.error.issues[0]?.message ?? "Enter a message" }
}
