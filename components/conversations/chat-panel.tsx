"use client"

import {
  useCallback,
  useMemo,
  useRef,
  type Dispatch,
  type SetStateAction,
} from "react"
import {
  useMutationState,
  useQueryClient,
} from "@tanstack/react-query"
import { ArrowLeft, MessagesSquare } from "lucide-react"
import { HTTPError } from "ky"
import { useSession } from "next-auth/react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import type { UpdateConversationRequest } from "@/lib/api/conversation-schemas"
import {
  useConversation,
  useConversationMessages,
} from "@/lib/conversations/conversations.hooks"
import { useUpdateConversationStatus } from "@/lib/conversations/conversations.mutation"
import { conversationMutationKeys } from "@/lib/conversations/conversations.keys"
import { getConversationErrorMessage } from "@/lib/conversations/conversations.errors"
import {
  useConversationRead,
  type ReadAttempt,
} from "@/lib/conversations/use-conversation-read"
import {
  useConversationSend,
  type SendAttempt,
} from "@/lib/conversations/use-conversation-send"

import { ChatHeader } from "./chat-header"
import { MessageComposer } from "./message-composer"
import { flattenMessagePages } from "./message-history"
import { MessageList } from "./message-list"
import { MessagingWindow } from "./messaging-window"

type ChatPanelProps = {
  selectedConversationId: string | null
  mobileChatOpen: boolean
  readAttempts: Map<string, ReadAttempt>
  setReadAttempts: Dispatch<SetStateAction<Map<string, ReadAttempt>>>
  sendAttempts: Map<string, SendAttempt>
  setSendAttempts: Dispatch<SetStateAction<Map<string, SendAttempt>>>
  onBack: () => void
}

function isAccessError(error: unknown): boolean {
  return (
    error instanceof HTTPError &&
    [401, 403, 404].includes(error.response.status)
  )
}

export function ChatPanel({
  selectedConversationId,
  mobileChatOpen,
  readAttempts,
  setReadAttempts,
  sendAttempts,
  setSendAttempts,
  onBack,
}: ChatPanelProps) {
  const { data: session, status: sessionStatus } = useSession()

  const userId = session?.user.userId ?? ""
  const hotelId = session?.user.hotelId ?? ""
  const isAuthenticated = sessionStatus === "authenticated"

  const queryClient = useQueryClient()
  const chatRef = useRef<HTMLElement>(null)

  const detailQuery = useConversation(selectedConversationId)
  const messagesQuery = useConversationMessages(selectedConversationId)
  const statusMutation = useUpdateConversationStatus(selectedConversationId)

  const statusKey = useMemo(
    () =>
      conversationMutationKeys.status(
        userId,
        hotelId,
        selectedConversationId ?? ""
      ),
    [userId, hotelId, selectedConversationId]
  )

  const pendingStatuses = useMutationState({
    filters: {
      mutationKey: statusKey,
      exact: true,
      status: "pending",
    },
    select: (mutation) => {
      const variables = mutation.state.variables as
        | { payload: UpdateConversationRequest }
        | undefined

      return variables?.payload.status ?? null
    },
  })

  const pendingStatus = pendingStatuses.at(-1) ?? null
  const statusPending = pendingStatuses.length > 0

  const conversation =
    detailQuery.data?.id === selectedConversationId
      ? detailQuery.data
      : null

  const conversationId = conversation?.id

  const hasDetailError = detailQuery.isError && !conversation

  const hasAccessError =
    isAccessError(detailQuery.error) ||
    isAccessError(messagesQuery.error)

  const hasMessageError =
    messagesQuery.isError && !messagesQuery.data

  const messages = flattenMessagePages(
    messagesQuery.data?.pages ?? []
  )

  const latestMessage = messages.at(-1)

  const latestMessageId =
    latestMessage?.conversationId === selectedConversationId
      ? latestMessage.id
      : null

  const unreadCount = conversation?.unreadCount ?? 0
  const historyLoaded = Boolean(messagesQuery.data)

  const { fetchNextPage } = messagesQuery

  const loadOlder = useCallback(
    () => fetchNextPage({ cancelRefetch: false }),
    [fetchNextPage]
  )

  const { canRetryRead, retryRead } = useConversationRead({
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
  })

  const {
    canSend,
    sendAttempt,
    sendTextMessage,
    handleDraftChange,
  } = useConversationSend({
    userId,
    hotelId,
    isAuthenticated,
    conversation,
    selectedConversationId,
    hasAccessError,
    sendAttempts,
    setSendAttempts,
  })

  async function toggleStatus() {
    if (
      !isAuthenticated ||
      !userId ||
      !hotelId ||
      !conversation ||
      conversation.id !== selectedConversationId ||
      statusPending ||
      queryClient.isMutating({
        mutationKey: statusKey,
        exact: true,
      }) > 0
    ) return

    try {
      await statusMutation.mutateAsync({
        id: conversation.id,
        payload: {
          status: conversation.status === "OPEN" ? "CLOSED" : "OPEN",
        },
      })
    } catch (error) {
      toast.error(
        getConversationErrorMessage(
          error,
          "Could not update the conversation. Please try again."
        )
      )
    }
  }

  return (
    <section
      ref={chatRef}
      aria-label="Chat"
      className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-muted/30"
    >
      {!selectedConversationId ? (
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-6">
          <div className="max-w-sm text-center">
            <span
              className="mx-auto flex size-20 items-center justify-center rounded-3xl border bg-card text-primary shadow-sm"
              aria-hidden
            >
              <MessagesSquare
                className="size-9"
                strokeWidth={1.5}
              />
            </span>

            <h2 className="mt-5 text-lg font-semibold tracking-tight">
              Select a conversation to start chatting.
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              Your guest messages will appear here.
            </p>
          </div>
        </div>
      ) : (
        <>
          {(!conversation || hasAccessError) && (
            <div className="shrink-0 border-b bg-card p-3 md:hidden">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onBack}
              >
                <ArrowLeft className="size-4" />
                Back to conversations
              </Button>
            </div>
          )}

          {hasAccessError || hasDetailError ? (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
              <p className="text-sm font-medium">
                Could not load this conversation.
              </p>

              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void Promise.all([
                    detailQuery.refetch(),
                    messagesQuery.refetch(),
                  ])
                }}
              >
                Retry
              </Button>
            </div>
          ) : detailQuery.isPending ? (
            <div
              role="status"
              className="flex min-h-0 flex-1 items-center justify-center text-sm text-muted-foreground"
            >
              Loading conversation...
            </div>
          ) : !conversation ? (
            <div className="flex min-h-0 flex-1 items-center justify-center text-sm text-muted-foreground">
              This conversation is unavailable.
            </div>
          ) : (
            <>
              <ChatHeader
                conversation={conversation}
                onBack={onBack}
                onToggleStatus={toggleStatus}
                statusPending={statusPending}
                pendingStatus={pendingStatus}
              />

              {canRetryRead && (
                <div
                  role="alert"
                  className="absolute bottom-20 right-4 z-10 flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-lg border bg-card px-3 py-2 text-xs text-destructive shadow-sm"
                >
                  <span>
                    Could not mark this conversation as read.
                  </span>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={retryRead}
                  >
                    Retry
                  </Button>
                </div>
              )}

              <MessagingWindow
                key={`${conversation.id}:${conversation.isWindowOpen}:${conversation.windowExpiresAt ?? ""}`}
                conversation={conversation}
              />

              {messagesQuery.isPending ? (
                <div
                  role="status"
                  className="flex min-h-0 flex-1 items-center justify-center text-sm text-muted-foreground"
                >
                  Loading messages...
                </div>
              ) : hasMessageError ? (
                <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
                  <p className="text-sm font-medium">
                    Could not load message history.
                  </p>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void messagesQuery.refetch()}
                  >
                    Retry
                  </Button>
                </div>
              ) : (
                <MessageList
                  key={conversation.id}
                  messages={messages}
                  pageCount={messagesQuery.data?.pages.length ?? 0}
                  hasNextPage={Boolean(messagesQuery.hasNextPage)}
                  isFetching={messagesQuery.isFetching}
                  isFetchingNextPage={messagesQuery.isFetchingNextPage}
                  hasPageError={messagesQuery.isFetchNextPageError}
                  onLoadOlder={loadOlder}
                />
              )}

              <MessageComposer
                canSend={canSend}
                windowExpiresAt={conversation.windowExpiresAt}
                initialText={sendAttempt?.content ?? ""}
                operationKey={sendAttempt?.idempotencyKey ?? null}
                sendError={sendAttempt?.error}
                onEdit={handleDraftChange}
                onSend={sendTextMessage}
              />
            </>
          )}
        </>
      )}
    </section>
  )
}