"use client"

import { useEffect, useState } from "react"
import { getErrorMessage } from "@/lib/api/error"
import { readMockDispute, type MockDispute } from "@/lib/mock-dispute-data"

type MockDisputeState = {
  id: string
  dispute: MockDispute | null
  error: string
}

export function useMockDispute(id: string) {
  const [state, setState] = useState<MockDisputeState>({ id: "", dispute: null, error: "" })

  useEffect(() => {
    if (!id) return
    let active = true
    void Promise.resolve().then(() => {
      try {
        const dispute = readMockDispute(id)
        if (active) setState({ id, dispute, error: "" })
      } catch (error) {
        if (active) setState({ id, dispute: null, error: getErrorMessage(error) })
      }
    })
    return () => {
      active = false
    }
  }, [id])

  if (!id) return { dispute: null, error: "", isLoading: false }
  if (state.id !== id) return { dispute: null, error: "", isLoading: true }
  return { dispute: state.dispute, error: state.error, isLoading: false }
}
