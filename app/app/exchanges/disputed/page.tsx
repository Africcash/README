"use client"

import { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { DetailRow } from "@/components/layouts/app/detail-row"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { LoadingState } from "@/components/layouts/app/loading-state"
import { MobilePageHeader } from "@/components/layouts/app/mobile-page-header"
import { QueryErrorState } from "@/components/layouts/app/query-error-state"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { getErrorMessage } from "@/lib/api/error"
import { useExchange } from "@/lib/api/hooks/use-exchanges"
import { updateMockDispute } from "@/lib/mock-dispute-data"
import { useMockExchange } from "@/lib/use-mock-exchange"
import { useMockDispute } from "@/lib/use-mock-dispute"

export default function ExchangeDisputedPage() {
  const searchParams = useSearchParams()
  const demoId = searchParams.get("demo") ?? ""
  const isDemo = demoId.startsWith("demo-")
  const rawId = searchParams.get("id")
  const id = rawId ? Number(rawId) : Number.NaN
  const exchange = useExchange(id, !isDemo && Number.isFinite(id))
  const demoExchangeState = useMockExchange(isDemo ? demoId : "")
  const disputeState = useMockDispute(isDemo ? demoId : "")
  const [showReferenceInput, setShowReferenceInput] = useState(false)
  const [reference, setReference] = useState("")
  const [actionError, setActionError] = useState("")
  const [savedReference, setSavedReference] = useState("")

  if (isDemo && (demoExchangeState.isLoading || disputeState.isLoading)) return <LoadingState label="Loading dispute..." />
  if (isDemo && (demoExchangeState.error || disputeState.error)) {
    return <ErrorBanner title="Couldn't load demo dispute" text={demoExchangeState.error || disputeState.error} />
  }
  if (isDemo && (!demoExchangeState.exchange || !disputeState.dispute)) {
    return <ErrorBanner title="Dispute not found" text="Submit a dispute from an eligible demo transaction first." />
  }
  if (!isDemo && !Number.isFinite(id)) return <ErrorBanner title="No exchange selected" text="Open a dispute from an active exchange." />
  if (!isDemo && exchange.isLoading) return <LoadingState label="Loading dispute..." />
  if (!isDemo && (exchange.isError || !exchange.data)) {
    return <QueryErrorState error={exchange.error} onRetry={() => exchange.refetch()} title="Couldn't load this exchange" />
  }

  const live = !isDemo ? exchange.data : undefined
  const dispute = disputeState.dispute
  const caseId = dispute?.caseId ?? `DSP-${String(live?.exchange_id ?? id).slice(-3).padStart(3, "0")}`
  const requestId = dispute?.exchangeId ?? String(live?.exchange_id ?? "")
  const amount = disputeExchangeAmount(demoExchangeState.exchange?.usdcAmount, live?.usdc_amount)
  const reporter = demoExchangeState.exchange?.customer ?? live?.user_display_name ?? "Customer"
  const reason = dispute?.reason ?? live?.notes ?? "Cash not received"
  const evidence = savedReference || dispute?.evidence || ""

  function addReference() {
    if (!isDemo || !dispute || !reference.trim()) return
    try {
      updateMockDispute(demoId, { evidence: reference.trim() })
      setSavedReference(reference.trim())
      setReference("")
      setShowReferenceInput(false)
      setActionError("")
    } catch (error) {
      setActionError(getErrorMessage(error))
    }
  }

  if (dispute?.status === "resolved") {
    return (
      <div className="mx-auto max-w-md py-12 text-center">
        <Text size="lg" weight="semibold">Dispute resolved</Text>
        <Text size="sm" muted className="mt-2">Review the final resolution receipt.</Text>
        <Button className="mt-5 rounded-full" render={<Link href={`/app/exchanges/resolution-receipt?demo=${demoId}`}>View resolution receipt</Link>} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl">
      <MobilePageHeader title="Dispute under review" />
      <Text size="sm" muted className="hidden md:block">Exchanges / <span className="text-foreground">Dispute under review</span></Text>
      <h1 className="mt-4 text-2xl font-semibold">Dispute #{caseId}</h1>
      <div className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">Under review · Funds on hold</div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.8fr)]">
        <div className="space-y-4">
          <section className="rounded-2xl bg-white p-5">
            <DetailRow label="Transaction" value={`Cash-out #${requestId}`} />
            <DetailRow label="Held principal" value={`${amount} USDC`} />
            <DetailRow label="Reported by" value={`${reporter} · Customer`} />
            <DetailRow label="Reason" value={reason} />
            <DetailRow label="Evidence" value={evidence || "No reference attached"} />
          </section>

          <section className="rounded-2xl bg-white p-5">
            <ol className="space-y-3 text-sm">
              <li className="text-lime-800">✓ Dispute submitted · Today, 14:40</li>
              <li className="text-amber-700">· Authorized review · In progress</li>
              <li className="text-muted-foreground">3 · Decision &amp; Testnet confirmation</li>
            </ol>
          </section>

          {actionError && <ErrorBanner title="Couldn't save reference" text={actionError} />}
          {showReferenceInput ? (
            <div className="flex flex-col gap-3 sm:flex-row">
              <input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Add a supporting reference" className="min-w-0 flex-1 rounded-full border border-border bg-white px-4 py-3 text-sm" />
              <Button variant="outline" className="rounded-full" disabled={!reference.trim()} onClick={addReference}>Save reference</Button>
            </div>
          ) : (
            <Button variant="outline" className="w-full rounded-full" disabled={!isDemo} onClick={() => setShowReferenceInput(true)}>Add supporting reference</Button>
          )}
          {isDemo && (
            <Button size="sm" variant="link" className="px-0" render={<Link href={`/app/exchanges/resolve-dispute?demo=${demoId}`}>Open authorized resolver demo</Link>} />
          )}
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl bg-violet-50 p-5 text-violet-900">
            <Text weight="semibold">Normal settlement is blocked</Text>
            <Text size="sm" className="mt-2">Neither party can release or cancel this disputed escrow through the regular handover flow.</Text>
          </section>
          <Button size="lg" disabled className="w-full rounded-full">Release unavailable</Button>
          <Button variant="outline" className="w-full rounded-full" render={<Link href={isDemo ? `/app/exchanges/transaction?id=${demoId}` : `/app/exchanges/transaction?id=${id}`}>View transaction</Link>} />
          {isDemo && <Text size="xs" muted>Dispute review is simulated and stored in this browser.</Text>}
        </aside>
      </div>
    </div>
  )
}

function disputeExchangeAmount(demoAmount: number | undefined, liveAmount: string | undefined) {
  if (demoAmount !== undefined) return demoAmount.toFixed(2)
  const amount = Number(liveAmount)
  return Number.isFinite(amount) ? amount.toFixed(2) : "0.00"
}
