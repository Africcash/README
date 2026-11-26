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
import { useAgent } from "@/lib/api/hooks/use-agents"
import { mockAgentDirectory } from "@/lib/mock-agent-data"

export default function CapacityExceededPage() {
  const searchParams = useSearchParams()
  const rawAgentId = searchParams.get("agent")
  const agentId = rawAgentId ? Number(rawAgentId) : Number.NaN
  const requestedAmount = Number(searchParams.get("amount"))
  const agent = useAgent(agentId, Number.isFinite(agentId))

  if (!Number.isFinite(agentId) || !Number.isFinite(requestedAmount) || requestedAmount <= 0) {
    return <ErrorBanner title="Invalid cash-out request" text="Select an agent and enter a valid amount to continue." />
  }
  if (agent.isLoading) return <LoadingState label="Checking agent capacity..." />
  if (agent.isError || !agent.data) {
    return <QueryErrorState error={agent.error} onRetry={() => agent.refetch()} title="Couldn't check agent capacity" />
  }

  const sampleCapacity = mockAgentDirectory.find((item) => item.name === agent.data.name)?.cashOutCapacity
  const available = Number(agent.data.max_usdc_amount ?? sampleCapacity ?? 800)
  const aboveCapacity = Math.max(requestedAmount - available, 0)

  return (
    <div className="mx-auto max-w-5xl">
      <MobilePageHeader title="Capacity exceeded" />
      <Text size="sm" muted className="hidden md:block">Exchanges / <span className="text-foreground">Capacity exceeded</span></Text>
      <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.8fr)]">
        <div>
          <h1 className="text-2xl font-semibold">Amount exceeds capacity</h1>
          <div className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">Request not created</div>
          <Text size="sm" className="mt-4">Choose a smaller amount or another agent.</Text>
          <section className="mt-4 rounded-2xl bg-white p-5">
            <DetailRow label="Requested cash-out" value={`${requestedAmount.toLocaleString("en-NG")} USDC`} />
            <DetailRow label="Agent available" value={`${available.toLocaleString("en-NG")} USDC`} />
            <DetailRow label="Above capacity" value={`${aboveCapacity.toLocaleString("en-NG")} USDC`} valueColor="#B45309" />
          </section>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Button size="lg" className="rounded-full" render={<Link href={`/app/exchanges/new?agent=${agentId}&amount=${available}`}>Change to {available.toLocaleString("en-NG")} USDC</Link>} />
            <Button size="lg" variant="outline" className="rounded-full" render={<Link href="/app/agents">Find another agent</Link>} />
          </div>
        </div>

        <aside className="rounded-2xl bg-white p-5">
          <Text weight="semibold">Nothing has left your wallet</Text>
          <Text size="sm" muted className="mt-2">
            {agent.data.name} has {available.toLocaleString("en-NG")} USDC available. Your {requestedAmount.toLocaleString("en-NG")} USDC request was not created.
          </Text>
          <p className="mt-4 rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-800">Capacity is checked again when the agent accepts.</p>
        </aside>
      </div>
    </div>
  )
}
