"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { DetailRow } from "@/components/layouts/app/detail-row"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { LoadingState } from "@/components/layouts/app/loading-state"
import { MobilePageHeader } from "@/components/layouts/app/mobile-page-header"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { useMockDispute } from "@/lib/use-mock-dispute"
import { useMockExchange } from "@/lib/use-mock-exchange"
import { useExchange } from "@/lib/api/hooks/use-exchanges"

export default function ResolutionReceiptPage() {
  const searchParams = useSearchParams()
  const demoId = searchParams.get("demo") ?? ""
  const rawId = searchParams.get("id")
  const liveId = rawId ? Number(rawId) : Number.NaN
  const isDemo = demoId.startsWith("demo-")
  const liveExchange = useExchange(liveId, !isDemo && Number.isFinite(liveId))
  const mockDispute = useMockDispute(demoId)
  const mockExchange = useMockExchange(demoId)

  if (!isDemo) {
    if (!Number.isFinite(liveId)) return <ErrorBanner title="Exchange required" text="Open a resolved disputed exchange to view its receipt." />
    if (liveExchange.isLoading) return <LoadingState label="Loading resolution..." />
    if (liveExchange.isError || !liveExchange.data) return <ErrorBanner title="Couldn't load resolution" text="The exchange could not be loaded." />
    const live = liveExchange.data
    const refunded = live.status === "REFUNDED"
    return (
      <div className="mx-auto max-w-5xl">
        <MobilePageHeader title="Resolution receipt" />
        <h1 className="mt-4 text-2xl font-semibold">{refunded ? "Refund confirmed" : "Settlement confirmed"}</h1>
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl bg-white p-5">
            <p className="text-3xl font-semibold">{live.usdc_amount} USDC</p>
            <DetailRow label="Dispute" value={live.dispute?.id ? `#${live.dispute.id}` : "Dispute"} />
            <DetailRow label="Outcome" value={refunded ? "Refunded" : "Released"} />
            <DetailRow label="Resolution hash" value={live.resolution_tx_hash || live.refund_tx_hash || "Not recorded"} />
            <DetailRow label="Explorer" value={live.explorer_links?.resolution || live.explorer_links?.refund || "Unavailable"} />
            <Button className="mt-5 w-full rounded-full" render={<Link href="/app/exchanges">Back to transaction history</Link>} />
          </section>
        </div>
      </div>
    )
  }
  if (!demoId.startsWith("demo-")) return <ErrorBanner title="Demo receipt required" text="Resolution receipts are demo-only because no resolver API is available." />
  if (mockDispute.isLoading || mockExchange.isLoading) return <LoadingState label="Loading resolution receipt..." />
  if (mockDispute.error || mockExchange.error) return <ErrorBanner title="Couldn't load resolution receipt" text={mockDispute.error || mockExchange.error} />
  if (!mockDispute.dispute || !mockExchange.exchange || mockDispute.dispute.status !== "resolved" || !mockDispute.dispute.outcome) {
    return <ErrorBanner title="Resolution not found" text="The dispute must be resolved before a receipt is available." />
  }

  const caseData = mockDispute.dispute
  const exchangeData = mockExchange.exchange
  const isRefund = caseData.outcome === "refund"

  return (
    <div className="mx-auto max-w-5xl">
      <MobilePageHeader title="Resolution receipt" />
      <Text size="sm" muted className="hidden md:block">Disputes / <span className="text-foreground">Resolution receipt</span></Text>
      <h1 className="mt-4 text-2xl font-semibold">{isRefund ? "Refund confirmed" : "Settlement confirmed"} · Demo</h1>
      <div className="mt-4 rounded-lg bg-lime-50 px-4 py-3 text-sm text-lime-800">Resolved · {isRefund ? "Refunded to sender" : "Settled to agent"} in demo</div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.8fr)]">
        <section className="rounded-2xl bg-white p-5">
          <p className="text-3xl font-semibold">{exchangeData.usdcAmount.toFixed(2)} USDC</p>
          <Text size="sm" muted className="mt-2">{isRefund ? "Returned to the original sender" : "Released to the agent"}</Text>
          <DetailRow label="Dispute" value={caseData.caseId} />
          <DetailRow label="Request" value={`Cash-out #${exchangeData.exchangeId}`} />
          <DetailRow label="Destination" value={isRefund ? "GC7J…3P9FA" : exchangeData.agentName} />
          <DetailRow label="Outcome" value={isRefund ? "Refund approved" : "Settlement approved"} valueColor="#15803D" />
          <Button className="mt-5 w-full rounded-full" render={<Link href="/app/exchanges">Back to transaction history</Link>} />
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl bg-white p-5">
            <Text weight="semibold">Resolution record</Text>
            <DetailRow label="Resolved by" value="Authorized resolver" />
            <DetailRow label="Reference" value={caseData.resolutionReference || "Not submitted"} />
            <DetailRow label="Network" value="Stellar Testnet · Demo" />
            <Text size="sm" muted className="mt-3">{caseData.rationale}</Text>
          </section>
          <p className="rounded-lg bg-lime-50 px-3 py-2 text-sm text-lime-800">
            Cash-out capacity reservation {isRefund ? "released" : "consumed"} in demo state.
          </p>
          <Text size="xs" muted>Demo reference only. Production receipts require a verified network transaction.</Text>
        </aside>
      </div>
    </div>
  )
}
