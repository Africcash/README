"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { DetailRow } from "@/components/layouts/app/detail-row"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { ExchangeStepper } from "@/components/layouts/app/exchange-stepper"
import { LoadingState } from "@/components/layouts/app/loading-state"
import { MobilePageHeader } from "@/components/layouts/app/mobile-page-header"
import { QueryErrorState } from "@/components/layouts/app/query-error-state"
import { StatusPill } from "@/components/layouts/app/status-pill"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { getErrorMessage } from "@/lib/api/error"
import { useExchange } from "@/lib/api/hooks/use-exchanges"
import { updateMockExchange, type MockExchangeFlow } from "@/lib/mock-exchange-flow"
import { useMockExchange } from "@/lib/use-mock-exchange"
import { useAcceptExchange } from "@/lib/api/hooks/use-exchanges"

function formatStatus(status: MockExchangeFlow["status"]) {
  if (status === "pending-agent") return "Pending · Awaiting agent acceptance"
  if (status === "accepted") return "Agent accepted · Awaiting wallet signature"
  if (status === "funded") return "Escrow funded"
  if (status === "released") return "Exchange complete"
  return "Request cancelled"
}

export default function ExchangeTransactionPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestId = searchParams.get("id") ?? ""
  const isDemo = requestId.startsWith("demo-")
  const id = requestId ? Number(requestId) : Number.NaN
  const exchange = useExchange(id, !isDemo && Number.isFinite(id))
  const acceptExchange = useAcceptExchange(id)
  const demoState = useMockExchange(isDemo ? requestId : "")
  const demo = demoState.exchange
  const [actionError, setActionError] = useState("")
  const demoError = actionError || demoState.error

  if (isDemo && demoError) {
    return <ErrorBanner title="Couldn't load demo request" text={demoError} />
  }
  if (isDemo && demoState.isLoading) {
    return <LoadingState label="Loading demo request..." />
  }
  if (isDemo && !demo) return <ErrorBanner title="Demo request not found" text="Return to your exchange history and open a valid request." />
  if (!isDemo && !Number.isFinite(id)) {
    return <ErrorBanner title="No request selected" text="Open a request from your exchange history." />
  }
  if (!isDemo && exchange.isLoading) return <LoadingState label="Loading exchange..." />
  if (!isDemo && (exchange.isError || !exchange.data)) {
    return <QueryErrorState error={exchange.error} onRetry={() => exchange.refetch()} title="Couldn't load this exchange" />
  }

  const live = !isDemo ? exchange.data : undefined
  const exchangeId = demo?.exchangeId ?? live?.exchange_id
  const direction = demo?.direction ?? "cash-out"
  const agentName = demo?.agentName ?? live?.agent_name ?? ""
  const usdcAmount = demo?.usdcAmount ?? Number(live?.usdc_amount ?? 0)
  const fiatAmount = demo?.fiatAmount ?? Number(live?.fiat_amount ?? 0)
  const isFunded = demo?.status === "funded" || live?.status === "FUNDED" || live?.status === "CASH_PENDING" || live?.status === "CASH_CONFIRMED"
  const isReleased = demo?.status === "released" || live?.status === "RELEASED"
  const isCancelled = demo?.status === "cancelled" || live?.status === "CANCELLED" || live?.status === "REFUNDED"
  const step = isCancelled ? 0 : isReleased ? 3 : isFunded ? 2 : 1

  function fundDemoRequest() {
    if (!demo) return
    try {
      const updated = updateMockExchange(demo.id, { status: "funded" })
      router.push(`/app/exchanges/escrow?demo=${updated.id}`)
    } catch (error) {
      setActionError(getErrorMessage(error))
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <MobilePageHeader title="Transaction details" />
      <Text size="sm" muted className="hidden md:block">Exchanges / <span className="text-foreground">Transaction details</span></Text>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Request #{exchangeId}</h1>
        {demo ? (
          <span className={`rounded-full px-3 py-1 text-xs ${isFunded || isReleased ? "bg-violet-50 text-violet-800" : isCancelled ? "bg-zinc-100 text-zinc-700" : "bg-amber-50 text-amber-800"}`}>{formatStatus(demo.status)}</span>
        ) : live ? (
          <StatusPill status={live.status} />
        ) : null}
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.8fr)]">
        <div className="space-y-4">
          <section className="rounded-2xl bg-white p-5">
            <DetailRow label="Type" value={direction === "cash-in" ? "Cash-in" : "Cash-out"} />
            <DetailRow label="Amount" value={`${usdcAmount.toFixed(2)} USDC`} />
            <DetailRow label="Simulated cash" value={`₦${fiatAmount.toLocaleString("en-NG")}`} />
            <DetailRow label="Selected agent" value={agentName} />
            {demo && <DetailRow label="Acceptance expires" value="04:59" />}
          </section>

          <section className="rounded-2xl bg-white p-5">
            <ExchangeStepper steps={["Request created", "Agent acceptance", "Wallet signature", "Cash handover"]} currentStep={step} />
          </section>

          {demoError && <ErrorBanner title="Couldn't update demo request" text={demoError} />}
          {isCancelled ? (
            <Button size="lg" className="w-full rounded-full" render={<Link href={`/app/exchanges/cancelled?${demo ? `demo=${demo.id}` : `id=${id}`}`}>View cancellation</Link>} />
          ) : isReleased ? (
            <Button size="lg" className="w-full rounded-full" render={<Link href={demo ? "/app/home" : `/app/exchanges/complete?id=${id}`}>{demo ? "Done" : "View completion"}</Link>} />
          ) : isFunded ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Button size="lg" className="rounded-full" render={<Link href={demo ? `/app/exchanges/escrow?demo=${demo.id}` : `/app/exchanges/escrow?id=${id}`}>View escrow</Link>} />
              <Button size="lg" variant="outline" className="rounded-full" render={<Link href={demo ? `/app/exchanges/cancel?demo=${demo.id}` : `/app/exchanges/cancel?id=${id}`}>Cancel &amp; refund</Link>} />
            </div>
          ) : demo?.status === "accepted" ? (
            <Button size="lg" className="w-full rounded-full" onClick={fundDemoRequest}>Sign &amp; fund escrow · Demo</Button>
          ) : demo ? (
            <Button size="lg" variant="outline" className="w-full rounded-full" render={<Link href={`/app/exchanges/cancel?demo=${demo.id}`}>Cancel request</Link>} />
          ) : live?.status === "INITIATED" ? (
            <Button size="lg" className="w-full rounded-full" disabled={acceptExchange.isPending} onClick={() => acceptExchange.mutate()}>
              {acceptExchange.isPending ? "Accepting..." : "Accept request"}
            </Button>
          ) : live?.status === "ACCEPTED" ? (
            <Button size="lg" className="w-full rounded-full" render={<Link href={`/app/exchanges/sign?id=${id}`}>Continue to wallet funding</Link>} />
          ) : (
            <Button size="lg" variant="outline" className="w-full rounded-full" render={<Link href={`/app/exchanges/cancel?id=${id}`}>Cancel request</Link>} />
          )}
        </div>

        <aside className="rounded-2xl bg-white p-5">
          <Text weight="semibold">          {isReleased ? "Released" : isFunded ? "Escrow funded" : "Not funded"}</Text>
          <Text size="sm" muted className="mt-2">
            {isReleased ? "The exchange has been completed." : isFunded ? "Funds are locked in escrow. Complete the cash handover only after confirming the details." : "No funds have left your wallet. You sign only after the request is accepted."}
          </Text>
          <div className="mt-4 rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-800">
            {demo ? "Demo transaction state; no funds have moved." : "Transaction state is provided by the exchange API."}
          </div>
        </aside>
      </div>
    </div>
  )
}
