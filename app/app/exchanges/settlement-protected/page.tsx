"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { DetailRow } from "@/components/layouts/app/detail-row"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { LoadingState } from "@/components/layouts/app/loading-state"
import { MobilePageHeader } from "@/components/layouts/app/mobile-page-header"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { useMockExchange } from "@/lib/use-mock-exchange"

export default function SettlementProtectedPage() {
  const searchParams = useSearchParams()
  const demoId = searchParams.get("demo") ?? ""
  const demoState = useMockExchange(demoId)

  if (demoId !== "demo-1839") return <ErrorBanner title="Demo settlement required" text="Settlement-protection details are available for the completed sample exchange only." />
  if (demoState.isLoading) return <LoadingState label="Checking settlement status..." />
  if (demoState.error) return <ErrorBanner title="Couldn't load settlement" text={demoState.error} />
  if (!demoState.exchange || demoState.exchange.status !== "released") {
    return <ErrorBanner title="Settlement not completed" text="The release-protection screen is available only after a completed settlement." />
  }

  const exchange = demoState.exchange

  return (
    <div className="mx-auto max-w-5xl">
      <MobilePageHeader title="Settlement protected" />
      <Text size="sm" muted className="hidden md:block">Exchanges / <span className="text-foreground">Settlement protected</span></Text>
      <h1 className="mt-4 text-2xl font-semibold">Settlement already completed</h1>
      <div className="mt-4 rounded-lg bg-lime-50 px-4 py-3 text-sm text-lime-800">Completed · #1839 · Terminal state</div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.8fr)]">
        <div className="space-y-4">
          <section className="rounded-2xl bg-white p-5">
            <DetailRow label="Principal released" value={`${exchange.usdcAmount.toFixed(2)} USDC`} />
            <DetailRow label="Recipient agent" value={exchange.agentName} />
            <DetailRow label="Simulated cash received" value={`₦${exchange.fiatAmount.toLocaleString("en-NG")}`} />
            <DetailRow label="Settlement reference" value="4c8a…b12 · Demo" />
            <DetailRow label="Completed at" value="Today, 14:32" />
          </section>

          <section className="rounded-2xl bg-orange-50 p-5">
            <Text weight="semibold" className="text-orange-900">No additional funds moved</Text>
            <Text size="sm" className="mt-2 text-orange-900/80">This escrow is already settled. Refresh its verified status instead of signing another release.</Text>
          </section>

          <Button size="lg" className="w-full rounded-full" render={<Link href={`/app/exchanges/transaction?id=${exchange.id}`}>View completed transaction</Link>} />
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl bg-white p-5">
            <DetailRow label="Agent cash paid" value={`₦${exchange.fiatAmount.toLocaleString("en-NG")}`} />
            <DetailRow label="USDC received" value={`${exchange.usdcAmount.toFixed(2)} USDC`} />
            <DetailRow label="Reservation" value="Consumed once" valueColor="#15803D" />
            <Text size="sm" muted className="mt-3">Available and committed balances are reconciled from the confirmed settlement, not a repeated tap.</Text>
          </section>
          <Button size="lg" disabled className="w-full rounded-full">Release unavailable</Button>
          <Text size="xs" muted>This sample settlement is simulated and has no live Testnet transaction.</Text>
        </aside>
      </div>
    </div>
  )
}
