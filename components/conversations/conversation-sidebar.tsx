"use client"

import { useEffect, useRef, useState } from "react"
import { MessageCircle, Search } from "lucide-react"
import { useSession } from "next-auth/react"
import { HTTPError } from "ky"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useConversations } from "@/lib/conversations/conversations.hooks"
import { cn } from "@/lib/utils"
import { ConversationItem } from "./conversation-item"
import {
  flattenConversationPages,
  type ConversationFilter,
} from "./conversation-list"

const FILTERS = ["All", "Unread", "Open", "Closed"] as const

type ConversationSidebarProps = {
  selectedConversationId: string | null
  onSelectConversation: (id: string) => void
  mobileChatOpen: boolean
}

export function ConversationSidebar({
  selectedConversationId,
  onSelectConversation,
  mobileChatOpen,
}: ConversationSidebarProps) {
  const { data: session, status: sessionStatus } = useSession()
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [filter, setFilter] = useState<ConversationFilter>("All")
  const scrollRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [search])

  const conversationsQuery = useConversations({
    search: debouncedSearch || undefined,
    status: filter === "Open" ? "OPEN" : filter === "Closed" ? "CLOSED" : undefined,
    unreadOnly: filter === "Unread" ? true : undefined,
    limit: 20,
  })

  const {
    hasNextPage,
    isFetching,
    fetchNextPage,
  } = conversationsQuery

  const conversations = flattenConversationPages(conversationsQuery.data?.pages ?? [])
  const searchPending = search.trim() !== debouncedSearch

  const isLoading =
    sessionStatus === "loading" ||
    (sessionStatus === "authenticated" && conversationsQuery.isPending)

  const hasSessionError =
    sessionStatus === "unauthenticated" ||
    (sessionStatus === "authenticated" &&
      (!session?.user.userId || !session?.user.hotelId))

  const hasAccessError =
    conversationsQuery.error instanceof HTTPError &&
    [401, 403].includes(conversationsQuery.error.response.status)

  const hasInitialError =
    hasAccessError ||
    (conversationsQuery.isError && !conversationsQuery.data)

  const hasPageError =
    conversationsQuery.isFetchNextPageError && Boolean(conversationsQuery.data)

  const pageCount = conversationsQuery.data?.pages.length ?? 0

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [debouncedSearch, filter])

  useEffect(() => {
    const root = scrollRef.current
    const sentinel = sentinelRef.current

    if (
      !root || !sentinel || !hasNextPage ||
      isFetching || hasPageError || hasSessionError ||
      hasInitialError || isLoading || searchPending
    ) return

    let requested = false

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || requested || root.getClientRects().length === 0) return
        requested = true
        void fetchNextPage({ cancelRefetch: false })
      },
      { root }
    )

    observer.observe(sentinel)

    return () => observer.disconnect()
  }, [
    pageCount,
    debouncedSearch,
    filter,
    mobileChatOpen,
    hasNextPage,
    isFetching,
    fetchNextPage,
    hasPageError,
    hasSessionError,
    hasInitialError,
    isLoading,
    searchPending,
  ])

  const emptyState = debouncedSearch
    ? {
        title: "No conversations match your search",
        description: "Try another name or phone number.",
      }
    : filter !== "All"
      ? {
          title: "No conversations in this view",
          description: "Try a different filter.",
        }
      : {
          title: "No conversations yet",
          description: "Guest chats will appear here.",
        }

  function retryLoadMore() {
    if (hasNextPage && !isFetching) {
      void fetchNextPage({ cancelRefetch: false })
    }
  }

  return (
    <aside
      aria-label="Conversation list"
      className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-card md:w-[340px] md:flex-none md:border-r"
    >
      <div className="shrink-0 border-b px-4 pt-5 pb-4">
        <div className="mb-5 flex items-center gap-2.5">
          <span
            className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"
            aria-hidden
          >
            <MessageCircle className="size-4.5" />
          </span>

          <h1 className="text-xl font-semibold tracking-tight">
            Conversations
          </h1>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />

          <Input
            type="search"
            aria-label="Search conversations"
            value={search}
            maxLength={100}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name or phone"
            className="h-10 rounded-xl bg-muted/50 pl-9"
          />
        </div>

        <div
          role="group"
          aria-label="Conversation filters"
          className="mt-4 grid grid-cols-4 gap-1 rounded-xl bg-muted p-1"
        >
          {FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={filter === option}
              onClick={() => setFilter(option)}
              className={cn(
                "rounded-lg px-1 py-1.5 text-center text-xs",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                filter === option
                  ? "bg-card font-semibold text-foreground shadow-sm"
                  : "font-medium text-muted-foreground hover:text-foreground"
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        aria-live="polite"
      >
        {hasSessionError ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">
            {sessionStatus === "unauthenticated"
              ? "Sign in to view conversations."
              : "A valid user and hotel are required to view conversations."}
          </div>
        ) : searchPending || isLoading ? (
          <div
            role="status"
            aria-label="Loading conversations"
            className="space-y-4 p-4"
          >
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="flex animate-pulse items-center gap-3">
                <span className="size-11 shrink-0 rounded-full bg-muted" />
                <span className="min-w-0 flex-1 space-y-2">
                  <span className="block h-3 w-2/3 rounded bg-muted" />
                  <span className="block h-3 w-full rounded bg-muted" />
                </span>
              </div>
            ))}
          </div>
        ) : hasInitialError ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm font-medium">
              Could not load conversations
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Please try again.
            </p>

            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={() => void conversationsQuery.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : (
          <>
            {conversations.length > 0 ? (
              conversations.map((conversation) => (
                <ConversationItem
                  key={conversation.id}
                  conversation={conversation}
                  selected={conversation.id === selectedConversationId}
                  onSelect={() => onSelectConversation(conversation.id)}
                />
              ))
            ) : (
              <div className="px-5 py-10 text-center">
                <p className="text-sm font-medium">{emptyState.title}</p>

                <p className="mt-1 text-xs text-muted-foreground">
                  {emptyState.description}
                </p>

                {search && (
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4"
                    onClick={() => setSearch("")}
                  >
                    Clear search
                  </Button>
                )}
              </div>
            )}

            {hasPageError ? (
              <div className="p-4 text-center">
                <p className="mb-2 text-xs text-muted-foreground">
                  Could not load more conversations.
                </p>

                <Button
                  type="button"
                  variant="outline"
                  disabled={conversationsQuery.isFetching}
                  onClick={retryLoadMore}
                >
                  Retry loading
                </Button>
              </div>
            ) : conversationsQuery.hasNextPage ? (
              <div
                ref={sentinelRef}
                role="status"
                className="min-h-6 p-3 text-center text-xs text-muted-foreground"
              >
                {conversationsQuery.isFetchingNextPage && "Loading more conversations..."}
              </div>
            ) : null}
          </>
        )}
      </div>
    </aside>
  )
}