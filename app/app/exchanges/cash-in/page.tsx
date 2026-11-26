"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { AmountCard } from "@/components/layouts/app/amount-card"
import { AvatarComp } from "@/components/layouts/app/avatar-comp"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { FeeRow } from "@/components/layouts/app/fee-row"
import { LoadingState } from "@/components/layouts/app/loading-state"
import { MobilePageHeader } from "@/components/layouts/app/mobile-page-header"
import { QueryErrorState } from "@/components/layouts/app/query-error-state"
import { Appimages } from "@/components/reuseables/app_images"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { useAgent } from "@/lib/api/hooks/use-agents"
import { useCreateExchange } from "@/lib/api/hooks/use-exchanges"
import { getErrorMessage } from "@/lib/api/error"
import { mockAgentDirectory } from "@/lib/mock-agent-data"

const RATE_NGN_PER_USDC = 1_508
const COMMISSION_RATE = 0.01
const ESCROW_FEE_USDC = 0.05

export default function CashInRequestPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawAgentId = searchParams.get("agent")
  const agentId = rawAgentId ? Number(rawAgentId) : Number.NaN
  const agent = useAgent(agentId, Number.isFinite(agentId))
  const createExchange = useCreateExchange()
  const [amountNgn, setAmountNgn] = useState("301600")
  const [storageError, setStorageError] = useState("")

  if (!Number.isFinite(agentId)) {
    return <ErrorBanner title="No agent selected" text="Choose an agent profile before starting a cash-in request." />
  }
  if (agent.isLoading) return <LoadingState label="Loading agent..." />
  if (agent.isError || !agent.data) {
    return <QueryErrorState error={agent.error} onRetry={() => agent.refetch()} title="Couldn't load this agent" />
  }

  const data = agent.data
  const capacity = mockAgentDirectory.find((item) => item.name === data.name)?.cashInCapacity ?? 1_200
  const amount = Number(amountNgn)
  const usdcAmount = amount / RATE_NGN_PER_USDC
  const commission = usdcAmount * COMMISSION_RATE
  const netUsdc = usdcAmount - commission - ESCROW_FEE_USDC
  const isValid = Number.isFinite(amount) && amount > 0 && usdcAmount <= capacity

  function reviewRequest() {
    if (!isValid) return
    createExchange.mutate(
      { agent_id: data.id, transaction_type: "CASH_IN", usdc_amount: usdcAmount.toFixed(2), fiat_currency: "NGN" },
      {
        onSuccess: (exchange) => router.push(`/app/exchanges/transaction?id=${exchange.id}`),
        onError: (error) => setStorageError(getErrorMessage(error)),
      }
    )
  }

  return (
    <div className="mx-auto max-w-5xl">
      <MobilePageHeader title="Create cash-in request" />
      <Text size="sm" muted className="hidden md:block">Exchanges / <span className="text-foreground">Create cash-in request</span></Text>
      <h1 className="mt-4 hidden text-2xl font-semibold md:block">Create a cash-in request</h1>

      <div className="mt-5 grid gap-6 pb-24 md:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.8fr)] md:pb-0">
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl bg-white p-4">
            <AvatarComp src={data.avatar_url || Appimages.agentAvatarPlaceholder} alt={data.name} size="small" />
            <div>
              <Text weight="semibold">{data.name}</Text>
              <Text size="sm" className="text-violet-700">Cash-in · {capacity.toLocaleString("en-NG")} USDC available</Text>
            </div>
          </div>
          <AmountCard
            label="You give · Simulated cash"
            rightInfo="Cash amount in NGN"
            value={amountNgn}
            unit="NGN"
            editable
            onChange={(value) => { setAmountNgn(value); setStorageError("") }}
          />
          <AmountCard
            label="You receive"
            rightInfo={`Sample rate · ₦${RATE_NGN_PER_USDC.toLocaleString("en-NG")} / USDC`}
            value={usdcAmount.toFixed(2)}
            unit="USDC"
          />
          <Text size="xs" muted>Cash-in requests are demo-only while the API is unavailable. Confirm the cash handover with the agent before continuing.</Text>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-5">
            <FeeRow label="Rate" value={`₦${RATE_NGN_PER_USDC.toLocaleString("en-NG")} / USDC`} />
            <FeeRow label="Commission · illustrative" value={`${commission.toFixed(2)} USDC`} />
            <FeeRow label="Escrow fee" value={`${ESCROW_FEE_USDC.toFixed(2)} USDC`} />
            <FeeRow label="Net to your wallet" value={`${netUsdc.toFixed(2)} USDC`} />
          </div>
          {!isValid && amount > 0 && (
            <ErrorBanner title="Amount exceeds capacity" text={`${capacity.toLocaleString("en-NG")} USDC is available for cash-in with this agent.`} />
          )}
          {storageError && <ErrorBanner title="Couldn't save demo request" text={storageError} />}
          <Button size="lg" className="hidden w-full rounded-full md:flex" disabled={!isValid} onClick={reviewRequest}>Review cash-in request</Button>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-white p-4 md:hidden">
        <Button size="lg" className="w-full rounded-full" disabled={!isValid} onClick={reviewRequest}>Review cash-in request</Button>
      </div>
    </div>
  )
}
