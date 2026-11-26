"use client"

import Link from "next/link"
import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react"
import { AvailableBalanceCard } from "@/components/layouts/app/available-balance-card"
import { AgentDashboard } from "@/components/layouts/app/agent-dashboard"
import { EscrowBanner } from "@/components/layouts/app/escrow-banner"
import { MobileGreetingHeader } from "@/components/layouts/app/mobile-greeting-header"
import { NearbyAgentsCard } from "@/components/layouts/app/nearby-agents-card"
import { RecentActivityCard } from "@/components/layouts/app/recent-activity-card"
import { Button } from "@/components/ui/button"
import { useAuthMe } from "@/lib/api/hooks/use-auth"
import { useAgents } from "@/lib/api/hooks/use-agents"
import { useExchanges } from "@/lib/api/hooks/use-exchanges"
import { useStellarBalances } from "@/lib/api/hooks/use-stellar-balances"

const TERMINAL_STATUSES = ["RELEASED", "CANCELLED", "REFUNDED", "DISPUTED"]

function CustomerDashboard() {
  const me = useAuthMe()
  const balances = useStellarBalances()
  const agents = useAgents({ available: true })
  const exchanges = useExchanges()
  const activeExchange = exchanges.data?.find((exchange) => !TERMINAL_STATUSES.includes(exchange.status)) ?? null

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 pb-28 md:hidden">
        <MobileGreetingHeader />
        <AvailableBalanceCard usdc={balances.data?.usdc} isLoading={balances.isLoading} />
        <div className="grid grid-cols-2 gap-3">
          <Button size="lg" className="rounded-full" render={<Link href="/app/agents"><ArrowUpFromLine />Cash out</Link>} />
          <Button size="lg" variant="outline" className="rounded-full" render={<Link href="/app/agents"><ArrowDownToLine />Cash in</Link>} />
        </div>
        <EscrowBanner exchange={activeExchange} />
        <NearbyAgentsCard
          agents={agents.data?.slice(0, 4)}
          isLoading={agents.isLoading}
          error={agents.error}
          onRetry={() => agents.refetch()}
        />
        <RecentActivityCard
          exchanges={exchanges.data?.slice(0, 2)}
          isLoading={exchanges.isLoading}
          error={exchanges.error}
          onRetry={() => exchanges.refetch()}
        />
      </div>

      <div className="hidden md:block">
        <h1 className="text-2xl font-semibold">Hey {me.data?.display_name || "there"}!</h1>
        <div className="mt-5 grid grid-cols-5 gap-6">
          <div className="col-span-3 flex flex-col gap-4">
            <AvailableBalanceCard usdc={balances.data?.usdc} isLoading={balances.isLoading} />
            <div className="grid grid-cols-2 gap-3">
              <Button size="lg" className="rounded-full" render={<Link href="/app/agents"><ArrowUpFromLine />Cash out</Link>} />
              <Button size="lg" variant="outline" className="rounded-full" render={<Link href="/app/agents"><ArrowDownToLine />Cash in</Link>} />
            </div>
            <EscrowBanner exchange={activeExchange} />
          </div>
          <div className="col-span-2">
            <NearbyAgentsCard
              agents={agents.data?.slice(0, 4)}
              isLoading={agents.isLoading}
              error={agents.error}
              onRetry={() => agents.refetch()}
            />
          </div>
        </div>
        <div className="mt-8">
          <RecentActivityCard
            exchanges={exchanges.data}
            isLoading={exchanges.isLoading}
            error={exchanges.error}
            onRetry={() => exchanges.refetch()}
          />
        </div>
      </div>
    </div>
  )
}

export default function HomePage() {
  const me = useAuthMe()
  return me.data?.is_agent ? <AgentDashboard /> : <CustomerDashboard />
}
