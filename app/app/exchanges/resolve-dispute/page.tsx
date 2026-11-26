"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { DetailRow } from "@/components/layouts/app/detail-row"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { LoadingState } from "@/components/layouts/app/loading-state"
import { MobilePageHeader } from "@/components/layouts/app/mobile-page-header"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { getErrorMessage } from "@/lib/api/error"
import { updateMockDispute, type MockDisputeOutcome } from "@/lib/mock-dispute-data"
import { useMockDispute } from "@/lib/use-mock-dispute"
import { useMockExchange } from "@/lib/use-mock-exchange"
import { useExchange, useResolveDispute } from "@/lib/api/hooks/use-exchanges"

export default function ResolveDisputePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const demoId = searchParams.get("demo") ?? ""
  const rawId = searchParams.get("id")
  const liveId = rawId ? Number(rawId) : Number.NaN
  const isDemo = demoId.startsWith("demo-")
  const liveExchange = useExchange(liveId, !isDemo && Number.isFinite(liveId))
  const resolveDispute = useResolveDispute(liveId)
  const [txHash, setTxHash] = useState("")
  const dispute = useMockDispute(demoId)
  const exchange = useMockExchange(demoId)
  const [outcome, setOutcome] = useState<MockDisputeOutcome>("refund")
  const [rationale, setRationale] = useState("Simulated cash handover could not be verified. Refund the principal to the original sender.")
  const [actionError, setActionError] = useState("")

  if (!isDemo) {
    if (!Number.isFinite(liveId)) return <ErrorBanner title="Dispute exchange required" text="Open a disputed exchange to resolve it." />
    if (liveExchange.isLoading) return <LoadingState label="Loading disputed exchange..." />
    if (liveExchange.isError || !liveExchange.data) return <ErrorBanner title="Couldn't load dispute" text={getErrorMessage(liveExchange.error)} />

    const live = liveExchange.data
    function submitLiveResolution() {
      if (txHash.trim().length < 10) return
      resolveDispute.mutate({
        decision: outcome === "refund" ? "REFUND" : "RELEASE",
        resolution_notes: rationale.trim(),
        tx_hash: txHash.trim(),
      }, {
        onSuccess: () => router.push(`/app/exchanges/resolution-receipt?id=${liveId}`),
      })
    }

    return (
      <div className="mx-auto max-w-5xl">
        <MobilePageHeader title="Authorized resolution" />
        <h1 className="mt-4 text-2xl font-semibold">Resolve dispute #{live.dispute?.id ?? live.exchange_id}</h1>
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl bg-white p-5">
            <DetailRow label="Dispute / transaction" value={`#${live.dispute?.id ?? live.exchange_id} / #${live.exchange_id}`} />
            <DetailRow label="Customer / agent" value={`${live.user_display_name} / ${live.agent_name}`} />
            <DetailRow label="Held in escrow" value={`${live.usdc_amount} USDC`} />
            <DetailRow label="Reason" value={live.dispute?.reason || live.notes || "Dispute"} />
          </section>
          <div className="space-y-4">
            <fieldset className="rounded-2xl bg-white p-5">
              <legend className="text-sm font-medium">Decision</legend>
              <label className="mt-3 flex items-center gap-2 text-sm"><input type="radio" checked={outcome === "refund"} onChange={() => setOutcome("refund")} /> Refund customer</label>
              <label className="mt-2 flex items-center gap-2 text-sm"><input type="radio" checked={outcome === "settle"} onChange={() => setOutcome("settle")} /> Settle to agent</label>
            </fieldset>
            <textarea value={rationale} onChange={(event) => setRationale(event.target.value)} rows={4} className="w-full rounded-2xl border border-border bg-white p-4 text-sm" placeholder="Resolution rationale" />
            <input value={txHash} onChange={(event) => setTxHash(event.target.value)} placeholder="On-chain resolution transaction hash" className="w-full rounded-full border border-border bg-white px-4 py-3 text-sm" />
            {resolveDispute.isError && <ErrorBanner title="Couldn't resolve dispute" text={getErrorMessage(resolveDispute.error)} />}
            <Button size="lg" className="w-full rounded-full" disabled={!rationale.trim() || txHash.trim().length < 10 || resolveDispute.isPending} onClick={submitLiveResolution}>
              {resolveDispute.isPending ? "Submitting..." : "Submit authorized resolution"}
            </Button>
          </div>
        </div>
      </div>
    )
  }
  if (dispute.isLoading || exchange.isLoading) return <LoadingState label="Loading dispute case..." />
  if (dispute.error || exchange.error) return <ErrorBanner title="Couldn't load dispute case" text={dispute.error || exchange.error} />
  if (!dispute.dispute || !exchange.exchange) return <ErrorBanner title="Dispute case not found" text="Open an active demo dispute to review its resolution." />
  if (dispute.dispute.status === "resolved") {
    return <Button className="rounded-full" render={<Link href={`/app/exchanges/resolution-receipt?demo=${demoId}`}>View resolution receipt</Link>} />
  }

  function reviewDecision() {
    if (!rationale.trim()) return
    try {
      updateMockDispute(demoId, {
        status: "resolved",
        outcome,
        rationale: rationale.trim(),
        resolutionReference: "9b5e…a04c · Demo",
      })
      router.push(`/app/exchanges/resolution-receipt?demo=${demoId}`)
    } catch (error) {
      setActionError(getErrorMessage(error))
    }
  }

  const caseData = dispute.dispute
  const exchangeData = exchange.exchange
  const receiver = outcome === "refund" ? "GC7J…3P9FA" : exchangeData.agentName

  return (
    <div className="mx-auto max-w-5xl">
      <MobilePageHeader title="Authorized resolution" />
      <Text size="sm" muted className="hidden md:block">Disputes / <span className="text-foreground">Authorized resolution</span></Text>
      <h1 className="mt-4 text-2xl font-semibold">Resolve dispute #{caseData.caseId}</h1>
      <div className="mt-4 rounded-lg bg-violet-50 px-4 py-3 text-sm text-violet-800">Authorized resolver view · Restricted access · Demo</div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.8fr)]">
        <div className="space-y-4">
          <section className="rounded-2xl bg-white p-5">
            <DetailRow label="Dispute / transaction" value={`${caseData.caseId} / #${exchangeData.exchangeId}`} />
            <DetailRow label="Customer / agent" value={`${exchangeData.customer} / ${exchangeData.agentName}`} />
            <DetailRow label="Held in escrow" value={`${exchangeData.usdcAmount.toFixed(2)} USDC`} />
            <DetailRow label="Evidence" value={caseData.evidence || "No reference attached"} />
          </section>

          <fieldset className="rounded-2xl bg-white p-5">
            <legend className="px-1 text-sm font-medium">Decision</legend>
            <div className="flex flex-col gap-3 sm:flex-row">
              {([
                ["refund", "Refund customer"],
                ["settle", "Settle to agent"],
              ] as const).map(([value, label]) => (
                <label key={value} className="flex flex-1 items-center gap-2 rounded-lg border border-border px-3 py-3 text-sm">
                  <input type="radio" name="resolution" value={value} checked={outcome === value} onChange={() => setOutcome(value)} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="block rounded-2xl bg-white p-5">
            <span className="text-sm font-medium">Resolution rationale · Required</span>
            <textarea value={rationale} onChange={(event) => setRationale(event.target.value)} rows={4} className="mt-3 w-full resize-none rounded-lg border border-border p-3 text-sm outline-none" />
          </label>

          {actionError && <ErrorBanner title="Couldn't save resolution" text={actionError} />}
          <Button size="lg" className="w-full rounded-full" disabled={!rationale.trim()} onClick={reviewDecision}>Review &amp; sign {outcome} decision</Button>
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl bg-orange-50 p-5">
            <Text weight="semibold" className="text-orange-900">Only an authorized wallet may execute</Text>
            <Text size="sm" className="mt-2 text-orange-900/80">Confirm the final outcome before signing. Settlement sends the held principal to the agent; refund returns it to the original sender.</Text>
            <DetailRow label="Outcome selected" value={outcome === "refund" ? "Refund" : "Settle to agent"} />
            <DetailRow label="Recipient" value={receiver} />
            <DetailRow label="Amount" value={`${exchangeData.usdcAmount.toFixed(2)} USDC`} />
          </section>
          <Text size="xs" muted>This workflow is a local demo. It does not authenticate resolver roles or submit a wallet transaction.</Text>
        </aside>
      </div>
    </div>
  )
}
