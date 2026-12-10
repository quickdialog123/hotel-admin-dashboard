"use client"

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react"
import { useFormik } from "formik"
import { Send } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { getConversationErrorMessage } from "@/lib/conversations/conversations.errors"

import { messageSchema, validateMessage } from "./message-schema"

type MessageComposerProps = {
  canSend: boolean
  windowExpiresAt: string | null
  initialText: string
  operationKey: string | null
  sendError?: string
  onEdit: () => void
  onSend: (text: string) => Promise<void>
}

export function MessageComposer({
  canSend,
  windowExpiresAt,
  initialText,
  operationKey,
  sendError,
  onEdit,
  onSend,
}: MessageComposerProps) {
  const submittingRef = useRef(false)
  const previousOperationKey = useRef(operationKey)
  const [windowNowMs, setWindowNowMs] = useState(() => Date.now())

  const formik = useFormik({
    initialValues: { text: initialText },
    validate: validateMessage,
    validateOnChange: false,
    validateOnBlur: false,

    onSubmit: async (values, helpers) => {
      if (
        !canSend ||
        submittingRef.current ||
        !windowExpiresAt ||
        !(Date.parse(windowExpiresAt) > Date.now())
      ) return

      const result = messageSchema.safeParse(values)
      if (!result.success) return

      submittingRef.current = true

      try {
        await onSend(result.data.text)
        helpers.resetForm({ values: { text: "" } })
      } catch (error) {
        helpers.setStatus(
          getConversationErrorMessage(
            error,
            "Could not send the message. Please try again."
          )
        )
      } finally {
        submittingRef.current = false
      }
    },
  })

  const resetForm = formik.resetForm

  useEffect(() => {
    const completed =
      previousOperationKey.current !== null && operationKey === null

    previousOperationKey.current = operationKey

    if (completed) {
      resetForm({ values: { text: "" } })
    }
  }, [operationKey, resetForm])

  useEffect(() => {
    if (!windowExpiresAt) return

    const remainingMs = Date.parse(windowExpiresAt) - Date.now()

    const timer = window.setTimeout(
      () => setWindowNowMs(Date.now()),
      Math.max(0, remainingMs + 1)
    )

    return () => window.clearTimeout(timer)
  }, [windowExpiresAt])

  const textError =
    formik.submitCount > 0 ? formik.errors.text : undefined

  const displayedSendError =
    typeof formik.status === "string" ? formik.status : sendError

  const windowActive = Boolean(
    windowExpiresAt && Date.parse(windowExpiresAt) > windowNowMs
  )

  const isDisabled =
    !canSend || !windowActive || formik.isSubmitting

  const isSendDisabled =
    isDisabled || !formik.values.text.trim()

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    formik.handleChange(event)

    if (formik.status) {
      formik.setStatus(undefined)
    }

    onEdit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key !== "Enter" ||
      event.shiftKey ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229
    ) {
      return
    }

    event.preventDefault()

    if (event.repeat || isDisabled || submittingRef.current) {
      return
    }

    void formik.submitForm()
  }

  return (
    <form
      onSubmit={formik.handleSubmit}
      className="shrink-0 border-t bg-card p-3 sm:p-4"
    >
      <div className="flex min-w-0 items-end gap-2">
        <Textarea
          name="text"
          aria-label="Message"
          aria-invalid={Boolean(textError)}
          aria-describedby={textError ? "message-error" : undefined}
          rows={1}
          value={formik.values.text}
          onChange={handleChange}
          onBlur={formik.handleBlur}
          onKeyDown={handleKeyDown}
          disabled={isDisabled}
          placeholder={
            canSend && windowActive
              ? "Type a message"
              : "Replies are unavailable for now"
          }
          className="min-h-11 max-h-40 min-w-0 flex-1 resize-none overflow-y-auto rounded-2xl bg-background px-4 py-2.5"
        />

        <Button
          type="submit"
          size="icon-lg"
          aria-label="Send message"
          disabled={isSendDisabled}
          className="size-11 rounded-xl"
        >
          <Send className="size-4" />
        </Button>
      </div>

      {textError && (
        <p id="message-error" className="mt-1 text-xs text-destructive">
          {textError}
        </p>
      )}

      {displayedSendError && (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {displayedSendError}
        </p>
      )}

      {displayedSendError && operationKey && (
        <p className="mt-1 text-xs text-muted-foreground">
          Retrying this draft uses the same request key. A message already marked Failed in history will not be resent.
        </p>
      )}
    </form>
  )
}