"use client"

import { useEffect, useState } from "react"
import { getErrorMessage } from "@/lib/api/error"
import { readMockAgentRequest, saveMockAgentRequest, type MockAgentRequestStatus } from "@/lib/mock-exchange-flow"

export function useMockAgentRequest() {
  const [status, setStatus] = useState<MockAgentRequestStatus>("pending")
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {
      try {
        const savedStatus = readMockAgentRequest()
        if (active) setStatus(savedStatus)
      } catch (caughtError) {
        if (active) setError(getErrorMessage(caughtError))
      }
    })
    return () => {
      active = false
    }
  }, [])

  function updateStatus(nextStatus: MockAgentRequestStatus) {
    saveMockAgentRequest(nextStatus)
    setStatus(nextStatus)
    setError("")
  }

  return { status, error, updateStatus }
}
