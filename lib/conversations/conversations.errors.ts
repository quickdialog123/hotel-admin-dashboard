import { HTTPError, TimeoutError } from "ky"

export function getConversationErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (error instanceof HTTPError) {
    switch (error.response.status) {
      case 401:
        return "Your session has expired. Please sign in again."
      case 403:
        return "You don't have permission to perform this action."
      case 404:
        return "This conversation is no longer available."
      case 409:
        return "This request conflicts with the current conversation state."
      case 429:
        return "Too many requests. Please try again later."
      default:
        return fallback
    }
  }

  if (error instanceof TimeoutError) {
    return "The request timed out. Please try again."
  }

  return fallback
}