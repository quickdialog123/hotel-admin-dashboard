import type {
  MessageListResponse,
  MessageResponse,
} from "@/lib/api/conversation-schemas"

import { APP_TIMEZONE, formatTime } from "@/lib/format"

const calendarFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: APP_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: APP_TIMEZONE,
  year: "numeric",
  month: "long",
  day: "numeric",
})

export type MessageGroup = {
  date: string
  label: string
  messages: MessageResponse[]
}

export function getCalendarDate(iso: string): string {
  const parts = calendarFormatter.formatToParts(new Date(iso))

  const year = parts.find((part) => part.type === "year")!.value
  const month = parts.find((part) => part.type === "month")!.value
  const day = parts.find((part) => part.type === "day")!.value

  return `${year}-${month}-${day}`
}

/** The API orders pages by timestamp descending, then ID descending. */
export function flattenMessagePages(
  pages: MessageListResponse[]
): MessageResponse[] {
  const seen = new Set<string>()

  const newestFirst = pages.flatMap((page) => page.items).filter((message) => {
    if (seen.has(message.id)) return false
    seen.add(message.id)
    return true
  })

  return newestFirst.reverse()
}

export function formatMessageTime(iso: string): string {
  return formatTime(iso)
}

export function groupMessagesByDate(
  messages: MessageResponse[],
  now: string
): MessageGroup[] {
  const today = getCalendarDate(now)

  const yesterdayDate = new Date(`${today}T00:00:00Z`)
  yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1)

  const yesterday = yesterdayDate.toISOString().slice(0, 10)
  const groups: MessageGroup[] = []

  for (const message of messages) {
    const date = getCalendarDate(message.timestamp)
    let group = groups.at(-1)

    if (group?.date !== date) {
      const label =
        date === today
          ? "Today"
          : date === yesterday
            ? "Yesterday"
            : dateFormatter.format(new Date(message.timestamp))

      group = {
        date,
        label,
        messages: [],
      }

      groups.push(group)
    }

    group.messages.push(message)
  }

  return groups
}