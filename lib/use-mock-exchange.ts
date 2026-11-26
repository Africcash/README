"use client"

import { useEffect, useState } from "react"
import { getErrorMessage } from "@/lib/api/error"
import { readMockExchange, type MockExchangeFlow } from "@/lib/mock-exchange-flow"

type MockExchangeState = {
  id: string
  exchange: MockExchangeFlow | null
  error: string
}

export function useMockExchange(id: string) {
  const [state, setState] = useState<MockExchangeState>({ id: "", exchange: null, error: "" })

  useEffect(() => {
    if (!id) return
    let active = true
    void Promise.resolve().then(() => {
      try {
        const exchange = readMockExchange(id)
        if (active) setState({ id, exchange, error: "" })
      } catch (error) {
        if (active) setState({ id, exchange: null, error: getErrorMessage(error) })
      }
    })
    return () => {
      active = false
    }
  }, [id])

  if (!id) return { exchange: null, error: "", isLoading: false }
  if (state.id !== id) return { exchange: null, error: "", isLoading: true }
  return { exchange: state.exchange, error: state.error, isLoading: false }
}
