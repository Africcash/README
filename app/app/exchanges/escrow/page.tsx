"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { DetailRow } from "@/components/layouts/app/detail-row"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { LoadingState } from "@/components/layouts/app/loading-state"
import { MobilePageHeader } from "@/components/layouts/app/mobile-page-header"
import { QueryErrorState } from "@/components/layouts/app/query-error-state"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { AppColors } from "@/components/reuseables/app_colors"
import { useExchange, useVerifyExchange } from "@/lib/api/hooks/use-exchanges"
import { useMockExchange } from "@/lib/use-mock-exchange"

function formatCountdown(timeoutTimestamp?: number) {
  if (!timeoutTimestamp) return "—"
  const ms = timeoutTimestamp * 1000 - Date.now()
  if (ms <= 0) return "Expired"
  const totalMinutes = Math.floor(ms / 60000)
  const seconds = Math.floor((ms % 60000) / 1000)
  return `${totalMinutes}:${seconds.toString().padStart(2, "0")}`
}

export default function EscrowLockPage() {
  const searchParams = useSearchParams()
  const demoId = searchParams.get("demo") ?? ""
  const isDemo = demoId.startsWith("demo-")
  const rawId = searchParams.get("id")
  const id = rawId ? Number(rawId) : Number.NaN
  const exchange = useExchange(id, !isDemo && Number.isFinite(id))
  const verification = useVerifyExchange(id)
  const demoState = useMockExchange(isDemo ? demoId : "")
  const demo = demoState.exchange

  if (isDemo && demoState.error) return <ErrorBanner title="Couldn't load demo escrow" text={demoState.error} />
  if (isDemo && demoState.isLoading) return <LoadingState label="Loading demo escrow..." />
  if (isDemo && !demo) return <ErrorBanner title="Demo escrow not found" text="Return to your exchange history and open a valid request." />
  if (isDemo && demo && demo.status !== "funded") {
    return (
      <div>
        <MobilePageHeader title="Escrow" />
        <ErrorBanner title="Escrow is not funded" text="This demo request has not been funded. Return to the transaction details to continue." />
        <Button className="mt-4 rounded-full" render={<Link href={`/app/exchanges/transaction?id=${demo.id}`}>View transaction details</Link>} />
      </div>
    )
  }
  if (!isDemo && !Number.isFinite(id)) return <ErrorBanner title="No exchange selected" text="Start a new exchange from an agent's profile." />
  if (!isDemo && exchange.isLoading) return <LoadingState label="Loading exchange..." />
  if (!isDemo && (exchange.isError || !exchange.data)) {
    return <QueryErrorState error={exchange.error} onRetry={() => exchange.refetch()} title="Couldn't load this exchange" />
  }

  const live = !isDemo ? exchange.data : undefined
  const exchangeId = demo?.exchangeId ?? live?.exchange_id
  const agentName = demo?.agentName ?? live?.agent_name ?? ""
  const usdcAmount = demo?.usdcAmount ?? Number(live?.usdc_amount ?? 0)
  const fiatAmount = demo?.fiatAmount ?? Number(live?.fiat_amount ?? 0)
  const verified = isDemo || live?.status === "CASH_PENDING" || live?.status === "CASH_CONFIRMED"
  const timeout = live?.timeout_timestamp

  return (
    <div className="mx-auto max-w-5xl">
      <MobilePageHeader title={isDemo ? "Escrow funded" : `Escrow #${exchangeId}`} />
      <Text size="sm" muted className="hidden md:block">Exchanges / <span className="text-foreground">Escrow #{exchangeId}</span></Text>
      <h1 className="mt-4 text-2xl font-semibold">Escrow #{exchangeId}</h1>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.8fr)]">
        <div className="space-y-4">
          <section className="rounded-2xl p-6 text-white" style={{ backgroundColor: AppColors.primaryPurple }}>
            <Text size="sm" className="text-white/75">Funded · Locked in Soroban{isDemo ? " · Demo" : ""}</Text>
            <p className="mt-2 text-3xl font-semibold">{usdcAmount.toFixed(2)} USDC</p>
            <Text size="sm" className="mt-2 text-white/75">Cash-out #{exchangeId} · {agentName}</Text>
          </section>

          <section className="rounded-2xl bg-white p-5">
            <DetailRow label="Agent verification" value={verified ? isDemo ? "Verified · Demo" : "Verified" : "Awaiting agent"} valueColor={verified ? "#15803D" : "#B45309"} />
            <DetailRow label="Simulated cash to collect" value={`₦${fiatAmount.toLocaleString("en-NG")}`} />
            <DetailRow label="Time remaining" value={formatCountdown(timeout)} />
          </section>

          <div className="grid gap-3 sm:grid-cols-2">
            <Button size="lg" className="rounded-full" render={<Link href={demo ? `/app/exchanges/handover?demo=${demo.id}` : `/app/exchanges/handover?id=${id}`}>Review handover &amp; release</Link>} />
            <Button size="lg" variant="outline" className="rounded-full" render={<Link href={demo ? `/app/exchanges/dispute?demo=${demo.id}` : `/app/exchanges/dispute?id=${id}`}>Report a problem</Link>} />
          </div>
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl bg-white p-5">
            <Text weight="semibold">Network details</Text>
            <DetailRow label="Network" value={isDemo ? "Stellar Testnet · Demo" : "Stellar"} />
            <DetailRow label="Contract" value={live?.escrow_contract_id || "CB7K…X20A · Demo"} />
            <DetailRow label="Funding reference" value={live?.lock_tx_hash || "Not submitted"} />
          </section>
          <p className="rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-800">
            {isDemo ? "Demo references only. No live contract or transfer exists." : "Verify the transaction hash on the network before confirming any cash handover."}
          </p>
          {!isDemo && (
            <Button
              variant="outline"
              className="w-full rounded-full"
              disabled={verification.isFetching}
              onClick={() => verification.refetch()}
            >
              {verification.isFetching ? "Verifying..." : "Verify Testnet transactions"}
            </Button>
          )}
        </aside>
      </div>
    </div>
  )
}
