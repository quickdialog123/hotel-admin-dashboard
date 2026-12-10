"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"

import { conversationKeys } from "@/lib/conversations/conversations.keys"

export function QueryProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const { data: session, status } = useSession()
  const userId = session?.user.userId ?? ""
  const hotelId = session?.user.hotelId ?? ""

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (failureCount, error) => {
              const status =
                typeof error === "object" &&
                error !== null &&
                "status" in error
                  ? Number(error.status)
                  : 0

              if (status >= 400 && status < 500) return false

              return failureCount < 2
            },
          },
          mutations: {
            retry: false,
          },
        },
      }),
  )

  useEffect(() => {
    if (status === "loading") return

    queryClient.removeQueries({
      predicate: (query) => {
        const [namespace, queryUserId, queryHotelId] = query.queryKey

        if (namespace !== conversationKeys.all[0]) return false

        return (
          status !== "authenticated" ||
          queryUserId !== userId ||
          queryHotelId !== hotelId
        )
      },
    })
  }, [queryClient, status, userId, hotelId])

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}