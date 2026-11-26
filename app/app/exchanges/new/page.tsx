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
import { useStellarBalances } from "@/lib/api/hooks/use-stellar-balances"
import { mockAgentDirectory } from "@/lib/mock-agent-data"

function resolveFiatCurrency(supportedCurrencies: unknown): string {
  if (Array.isArray(supportedCurrencies) && typeof supportedCurrencies[0] === "string") {
    return supportedCurrencies[0]
  }
  return "NGN"
}

export default function InitiateExchangePage() {
  const searchParams = useSearchParams()
  const rawAgentId = searchParams.get("agent")
  const agentId = rawAgentId ? Number(rawAgentId) : Number.NaN
  const initialAmount = searchParams.get("amount") ?? "500"

  return <CashOutRequestForm key={`${rawAgentId ?? "missing"}:${initialAmount}`} agentId={agentId} initialAmount={initialAmount} />
}

function CashOutRequestForm({ agentId, initialAmount }: { agentId: number; initialAmount: string }) {
  const router = useRouter()
  const agent = useAgent(agentId, Number.isFinite(agentId))
  const createExchange = useCreateExchange()
  const balances = useStellarBalances()

  const [amount, setAmount] = useState(initialAmount)

  if (!Number.isFinite(agentId)) {
    return <ErrorBanner title="No agent selected" text="Choose an agent from Find Agents to start an exchange." />
  }

  if (agent.isLoading) {
    return <LoadingState label="Loading agent..." />
  }

  if (agent.isError || !agent.data) {
    return <QueryErrorState error={agent.error} onRetry={() => agent.refetch()} title="Couldn't load this agent" />
  }

  const data = agent.data
  const fiatCurrency = resolveFiatCurrency(data.supported_currencies)
  const mockCapacity = mockAgentDirectory.find((item) => item.name === data.name)?.cashOutCapacity
  const cashOutCapacity = data.max_usdc_amount || (mockCapacity ? String(mockCapacity) : undefined)
  const exchangeRate = 1_508
  const agentFee = Number(data.fee_percentage)
  const commissionPercentage = Number.isFinite(agentFee) && agentFee >= 0 ? agentFee : 1
  const numericAmount = Number(amount)
  const commission = numericAmount * commissionPercentage / 100
  const escrowFee = 0.05
  const estimatedFiat = numericAmount * exchangeRate
  const isValidAmount =
    amount.length > 0 &&
    !Number.isNaN(numericAmount) &&
    numericAmount > 0 &&
    (!data.min_usdc_amount || numericAmount >= Number(data.min_usdc_amount))
  const exceedsCapacity = Boolean(cashOutCapacity && numericAmount > Number(cashOutCapacity))

  function handleContinue() {
    if (!isValidAmount) return
    if (exceedsCapacity) {
      router.push(`/app/exchanges/capacity?agent=${data.id}&amount=${numericAmount}`)
      return
    }

    createExchange.mutate(
      { agent_id: data.id, transaction_type: "CASH_OUT", usdc_amount: amount, fiat_currency: fiatCurrency },
      {
        onSuccess: (exchange) => {
          router.push(`/app/exchanges/sign?id=${exchange.id}`)
        },
      }
    )
  }

  return (
    <div>
      <MobilePageHeader title="Create cash-out request" />

      <Text size="sm" muted className="hidden md:block">
        Agents / <span className="text-foreground">Create cash-out request</span>
      </Text>

      <h1 className="mt-4 hidden text-2xl font-semibold md:block">Create a cash-out request</h1>

      <div className="mt-5 grid grid-cols-1 gap-8 pb-24 md:grid-cols-2 md:pb-0">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-2xl bg-white p-4">
            <AvatarComp src={data.avatar_url || Appimages.agentAvatarPlaceholder} alt={data.name} size="small" />
            <div>
              <Text weight="semibold">{data.name}</Text>
              <Text size="sm" className="text-violet-700">
                Cash-out · Capacity {cashOutCapacity ?? "not listed"} USDC
              </Text>
            </div>
          </div>

          <AmountCard
            label="You send · Simulated USDC"
            rightInfo={
              `Available wallet balance: ${balances.data?.usdc ?? (balances.isLoading ? "Loading..." : "Unavailable")} USDC`
            }
            value={amount}
            unit="USDC"
            editable
            onChange={setAmount}
          />

          <AmountCard
            label={`You receive · Simulated ${fiatCurrency}`}
            rightInfo={`Estimated rate: ₦${exchangeRate.toLocaleString("en-NG")} / USDC`}
            value={Math.round(estimatedFiat).toLocaleString("en-NG")}
            unit={fiatCurrency}
          />
          <Text size="xs" muted>Preview uses a sample rate. The agent confirms the final amount when accepting your request.</Text>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-white p-5">
            <FeeRow label="Rate" value={`₦${exchangeRate.toLocaleString("en-NG")} / USDC`} />
            <FeeRow label="Commission" value={`${commission.toFixed(2)} USDC`} />
            <FeeRow label="Escrow fee" value={`${escrowFee.toFixed(2)} USDC`} />
            <FeeRow label="Total wallet debit" value={`${(numericAmount + commission + escrowFee).toFixed(2)} USDC`} />
            <FeeRow label="Network fee" value="0.00001 XLM" />
          </div>

          {createExchange.isError && (
            <ErrorBanner title="Couldn't start exchange" text={getErrorMessage(createExchange.error)} />
          )}

          <Button
            size="lg"
            className="hidden w-full rounded-full md:flex"
            disabled={!isValidAmount || createExchange.isPending}
            onClick={handleContinue}
          >
            {createExchange.isPending ? "Creating request..." : "Review cash-out request"}
          </Button>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-white p-4 md:hidden">
        <Button
          size="lg"
          className="w-full rounded-full"
          disabled={!isValidAmount || createExchange.isPending}
          onClick={handleContinue}
        >
          {createExchange.isPending ? "Creating request..." : "Review cash-out request"}
        </Button>
      </div>
    </div>
  )
}
