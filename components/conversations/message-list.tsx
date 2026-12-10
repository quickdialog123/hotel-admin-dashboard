"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { ArrowDown, MessagesSquare } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { MessageResponse } from "@/lib/api/conversation-schemas"
import { MessageBubble } from "./message-bubble"
import { getCalendarDate, groupMessagesByDate } from "./message-history"

type MessageListProps = {
  messages: MessageResponse[]
  pageCount: number
  hasNextPage: boolean
  isFetching: boolean
  isFetchingNextPage: boolean
  hasPageError: boolean
  onLoadOlder: () => Promise<unknown>
}

const NEAR_BOTTOM_PX = 72

function isNearBottom(element: HTMLDivElement): boolean {
  return element.scrollHeight - element.scrollTop - element.clientHeight <= NEAR_BOTTOM_PX
}

type ScrollSnapshot = {
  height: number
  top: number
  pageCount: number
  latestId: string | null
  anchorId: string | null
  anchorTop: number
  jumpedToLatest: boolean
}

export function MessageList({
  messages,
  pageCount,
  hasNextPage,
  isFetching,
  isFetchingNextPage,
  hasPageError,
  onLoadOlder,
}: MessageListProps) {
  const latestId = messages.at(-1)?.id ?? null
  const scrollRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const initiallyPositioned = useRef(false)
  const nearBottom = useRef(true)
  const previousLatestId = useRef(latestId)
  const previousScroll = useRef<ScrollSnapshot | null>(null)
  const [showJumpToLatest, setShowJumpToLatest] = useState(false)
  const [dateReference, setDateReference] = useState(() => new Date().toISOString())
  const messageGroups = groupMessagesByDate(messages, dateReference)

  useEffect(() => {
    let currentDay = getCalendarDate(dateReference)
    const timer = window.setInterval(() => {
      const now = new Date().toISOString()
      const nextDay = getCalendarDate(now)
      if (nextDay !== currentDay) {
        currentDay = nextDay
        setDateReference(now)
      }
    }, 1000)

    return () => window.clearInterval(timer)
  }, [dateReference])

  useLayoutEffect(() => {
    const element = scrollRef.current
    if (!element) return

    if (!initiallyPositioned.current) {
      element.scrollTop = element.scrollHeight
      initiallyPositioned.current = true
      nearBottom.current = true
      return
    }

    const hasNewLatest = latestId !== null && latestId !== previousLatestId.current
    previousLatestId.current = latestId
    const pendingScroll = previousScroll.current

    if (pendingScroll && !isFetchingNextPage) {
      const { height, top, pageCount: capturedPageCount, anchorId, anchorTop } = pendingScroll
      if (pendingScroll.jumpedToLatest) {
        element.scrollTop = element.scrollHeight
      } else if (!hasPageError && pageCount > capturedPageCount) {
        const anchor = anchorId
          ? element.querySelector<HTMLElement>(`[data-message-id="${anchorId}"]`)
          : null
        if (anchor) {
          element.scrollTop += anchor.getBoundingClientRect().top - element.getBoundingClientRect().top - anchorTop
        } else if (latestId === pendingScroll.latestId) {
          element.scrollTop = top + element.scrollHeight - height
        }
      }
      previousScroll.current = null
    }

    if (hasNewLatest) {
      if (nearBottom.current && !pendingScroll) {
        element.scrollTop = element.scrollHeight
      } else {
        setShowJumpToLatest(true)
      }
    }

    nearBottom.current = isNearBottom(element)
    if (nearBottom.current) setShowJumpToLatest(false)
  }, [latestId, messages.length, pageCount, isFetchingNextPage, hasPageError])

  const captureScroll = useCallback((element: HTMLDivElement, capturedPageCount = pageCount) => {
    const rootTop = element.getBoundingClientRect().top
    const anchor = Array.from(element.querySelectorAll<HTMLElement>("[data-message-id]"))
      .find((message) => message.getBoundingClientRect().bottom > rootTop)
    previousScroll.current = {
      height: element.scrollHeight,
      top: element.scrollTop,
      pageCount: capturedPageCount,
      latestId,
      anchorId: anchor?.dataset.messageId ?? null,
      anchorTop: anchor ? anchor.getBoundingClientRect().top - rootTop : 0,
      jumpedToLatest: false,
    }
  }, [pageCount, latestId])

  useEffect(() => {
    const root = scrollRef.current
    const sentinel = sentinelRef.current
    if (!root || !sentinel || !hasNextPage || isFetching || hasPageError) return

    let requested = false
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || requested || !initiallyPositioned.current) return
        requested = true
        captureScroll(root)
        void onLoadOlder()
      },
      { root }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [captureScroll, hasNextPage, isFetching, hasPageError, onLoadOlder])

  function retryOlder() {
    if (!hasNextPage || isFetching) return
    const element = scrollRef.current
    if (element) {
      captureScroll(element)
    }
    void onLoadOlder()
  }

  function handleScroll() {
    const element = scrollRef.current
    if (!element) return
    const snapshot = previousScroll.current
    const atBottom = isNearBottom(element)
    if (snapshot && (!snapshot.jumpedToLatest || !atBottom)) {
      captureScroll(element, snapshot.pageCount)
    }
    nearBottom.current = atBottom
    if (atBottom) setShowJumpToLatest(false)
  }

  function jumpToLatest() {
    const element = scrollRef.current
    if (!element) return
    if (previousScroll.current) previousScroll.current.jumpedToLatest = true
    element.scrollTop = element.scrollHeight
    nearBottom.current = true
    setShowJumpToLatest(false)
  }

  return (
    <div className="relative min-h-0 min-w-0 flex-1">
      <div
        ref={scrollRef}
        aria-label="Message history"
        onScroll={handleScroll}
        className="h-full overflow-x-hidden overflow-y-auto overscroll-contain px-4 py-5 sm:px-6"
      >
        {messages.length === 0 ? (
          <div className="flex min-h-full flex-col items-center justify-center text-center text-muted-foreground">
            <MessagesSquare className="size-8" strokeWidth={1.5} aria-hidden />
            <p className="mt-3 text-sm font-medium text-foreground">No messages yet</p>
            <p className="mt-1 text-sm">Messages with this guest will appear here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {hasPageError ? (
              <div className="text-center">
                <p className="mb-2 text-xs text-muted-foreground">Could not load older messages.</p>
                <Button type="button" variant="outline" disabled={isFetching} onClick={retryOlder}>
                  Retry loading
                </Button>
              </div>
            ) : hasNextPage ? (
              <div ref={sentinelRef} className="min-h-4 text-center text-xs text-muted-foreground">
                {isFetchingNextPage && "Loading older messages..."}
              </div>
            ) : null}

            {messageGroups.map((group) => (
              <section key={group.date} aria-label={group.label} className="space-y-3">
                <div className="flex justify-center">
                  <time
                    dateTime={group.date}
                    className="rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground shadow-sm"
                  >
                    {group.label}
                  </time>
                </div>

                {group.messages.map((message) => (
                  <div key={message.id} data-message-id={message.id}>
                    <MessageBubble message={message} />
                  </div>
                ))}
              </section>
            ))}
          </div>
        )}
      </div>

      {showJumpToLatest && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={jumpToLatest}
          className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2 gap-1.5 shadow-md"
        >
          <ArrowDown className="size-3.5" aria-hidden />
          Jump to latest
        </Button>
      )}
    </div>
  )
}
