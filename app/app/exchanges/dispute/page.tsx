"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { DetailRow } from "@/components/layouts/app/detail-row"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { LoadingState } from "@/components/layouts/app/loading-state"
import { MobilePageHeader } from "@/components/layouts/app/mobile-page-header"
import { QueryErrorState } from "@/components/layouts/app/query-error-state"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { getErrorMessage } from "@/lib/api/error"
import { useDisputeExchange, useExchange } from "@/lib/api/hooks/use-exchanges"
import { createMockDispute } from "@/lib/mock-dispute-data"
import { useMockExchange } from "@/lib/use-mock-exchange"

const reasons = [
  "Cash not received",
  "Agent did not show up",
  "Cash amount did not match",
  "Agent requested extra fees",
  "Other",
]

export default function ReportIssuePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const demoId = searchParams.get("demo") ?? ""
  const isDemo = demoId.startsWith("demo-")
  const rawId = searchParams.get("id")
  const id = rawId ? Number(rawId) : Number.NaN
  const exchange = useExchange(id, !isDemo && Number.isFinite(id))
  const demoState = useMockExchange(isDemo ? demoId : "")
  const disputeExchange = useDisputeExchange(id)

  const [reason, setReason] = useState(reasons[0])
  const [details, setDetails] = useState("")
  const [evidence, setEvidence] = useState("")
  const [demoError, setDemoError] = useState("")

  if (isDemo && demoState.isLoading) return <LoadingState label="Loading request..." />
  if (isDemo && demoState.error) return <ErrorBanner title="Couldn't load request" text={demoState.error} />
  if (isDemo && !demoState.exchange) return <ErrorBanner title="Request not found" text="Open an active exchange to report a problem." />
  if (!isDemo && !Number.isFinite(id)) return <ErrorBanner title="No exchange selected" text="Open an active exchange to report a problem." />
  if (!isDemo && exchange.isLoading) return <LoadingState label="Loading exchange..." />
  if (!isDemo && (exchange.isError || !exchange.data)) {
    return <QueryErrorState error={exchange.error} onRetry={() => exchange.refetch()} title="Couldn't load this exchange" />
  }

  const live = !isDemo ? exchange.data : undefined
  const requestId = demoState.exchange?.exchangeId ?? live?.exchange_id
  const amount = demoState.exchange?.usdcAmount ?? Number(live?.usdc_amount ?? 0)
  const isValid = reason.trim().length > 0 && details.trim().length > 0

  function submitDispute() {
    if (!isValid) return
    if (isDemo) {
      try {
        createMockDispute(demoId, reason, details.trim(), evidence.trim())
        router.push(`/app/exchanges/disputed?demo=${demoId}`)
      } catch (error) {
        setDemoError(getErrorMessage(error))
      }
      return
    }

    const report = [
      reason,
      `Details: ${details.trim()}`,
    ].filter(Boolean).join("\n")
    disputeExchange.mutate(
      {
        reason: report,
        evidence_references: evidence.trim() ? [evidence.trim()] : undefined,
      },
      { onSuccess: () => router.push(`/app/exchanges/disputed?id=${id}`) }
    )
  }

  return (
    <div className="mx-auto max-w-5xl">
      <MobilePageHeader title="Raise dispute" />
      <Text size="sm" muted className="hidden md:block">Exchanges / <span className="text-foreground">Raise dispute</span></Text>
      <h1 className="mt-4 text-2xl font-semibold">Report a problem</h1>
      <div className="mt-4 rounded-lg bg-violet-50 px-4 py-3 text-sm text-violet-800">
        Eligible · #{requestId} · {amount.toFixed(2)} USDC funded{isDemo ? " · Demo" : ""}
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.8fr)]">
        <div className="space-y-3">
          <label className="block rounded-xl border border-border bg-white px-4 py-3">
            <span className="block text-xs text-muted-foreground">Reason · Required</span>
            <select value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1 w-full bg-transparent text-sm outline-none">
              {reasons.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>

          <label className="block rounded-xl border border-border bg-white px-4 py-3">
            <span className="block text-xs text-muted-foreground">What happened? · Required</span>
            <textarea
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              placeholder="Explain what happened and what resolution you expect."
              rows={3}
              className="mt-1 w-full resize-none bg-transparent text-sm outline-none"
            />
          </label>

          <label className="block rounded-xl border border-border bg-white px-4 py-3">
            <span className="block text-xs text-muted-foreground">Supporting reference</span>
            <input
              value={evidence}
              onChange={(event) => setEvidence(event.target.value)}
              placeholder="Handover ACX-7842 · conversation-1847.pdf"
              className="mt-1 w-full bg-transparent text-sm outline-none"
            />
          </label>

          {(disputeExchange.isError || demoError) && (
            <ErrorBanner title="Couldn't submit dispute" text={demoError || getErrorMessage(disputeExchange.error)} />
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Button size="lg" className="rounded-full" disabled={!isValid || disputeExchange.isPending} onClick={submitDispute}>
              {disputeExchange.isPending ? "Submitting..." : "Submit dispute & hold funds"}
            </Button>
            <Button size="lg" variant="outline" className="rounded-full" render={<Link href={isDemo ? `/app/exchanges/transaction?id=${demoId}` : `/app/exchanges/transaction?id=${id}`}>Back to transaction</Link>} />
          </div>
          {isDemo && <Text size="xs" muted>Demo disputes are saved in this browser only.</Text>}
        </div>

        <aside className="h-fit rounded-2xl bg-orange-50 p-5">
          <Text weight="semibold" className="text-orange-900">{amount.toFixed(2)} USDC will stay on hold</Text>
          <Text size="sm" className="mt-2 text-orange-900/80">
            Normal release and cancellation are blocked while the dispute is open. An authorized resolver decides settlement or refund.
          </Text>
          {!isDemo && live && (
            <div className="mt-4 divide-y divide-orange-900/10">
              <DetailRow label="Agent" value={live.agent_name} />
              <DetailRow label="Request" value={`Cash-out #${live.exchange_id}`} />
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
