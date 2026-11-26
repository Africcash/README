"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ChevronRight, RefreshCw, Search } from "lucide-react"
import { EmptyState } from "@/components/layouts/app/empty-state"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { LoadingState } from "@/components/layouts/app/loading-state"
import { MobilePageHeader } from "@/components/layouts/app/mobile-page-header"
import { FilterPill } from "@/components/layouts/app/filter-pill"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { useExchanges } from "@/lib/api/hooks/use-exchanges"
import { mockTransactionHistory } from "@/lib/mock-transaction-history"
import { useMockAgentRequest } from "@/lib/use-mock-agent-request"
import { useMockDispute } from "@/lib/use-mock-dispute"
import type { Exchange } from "@/lib/api/types"

type HistoryFilter = "all" | "pending" | "completed" | "refunded"
type HistoryEntry = {
  key: string
  exchangeId: string
  agent: string
  direction: string
  amount: string
  status: string
  category: Exclude<HistoryFilter, "all">
  href: string
  isDemo?: boolean
}

function liveCategory(status: Exchange["status"]): Exclude<HistoryFilter, "all"> {
  if (status === "RELEASED") return "completed"
  if (status === "REFUNDED" || status === "CANCELLED") return "refunded"
  return "pending"
}

export default function ExchangeHistoryPage() {
  const exchanges = useExchanges()
  const agentRequest = useMockAgentRequest()
  const dispute = useMockDispute("demo-1847")
  const [filter, setFilter] = useState<HistoryFilter>("all")
  const [search, setSearch] = useState("")

  const allRows = useMemo(() => {
    const disputedResolved = dispute.dispute?.status === "resolved"
    const demoRows: HistoryEntry[] = mockTransactionHistory.map((item) => {
      if (item.exchangeId === 1847) {
        return {
          key: item.id,
          exchangeId: `#${item.exchangeId}`,
          agent: item.agent,
          direction: item.direction,
          amount: `${item.amount.toFixed(2)} USDC`,
          status: disputedResolved ? "Refunded · Resolved dispute" : "Disputed · Under review",
          category: disputedResolved ? "refunded" : "pending",
          href: disputedResolved ? `/app/exchanges/resolution-receipt?demo=${item.id}` : `/app/exchanges/disputed?demo=${item.id}`,
          isDemo: true,
        }
      }
      if (item.exchangeId === 1852) {
        const status = agentRequest.status === "accepted" ? "Pending · Awaiting signature" : agentRequest.status === "declined" ? "Refunded · Request declined" : item.statusLabel
        return {
          key: item.id,
          exchangeId: `#${item.exchangeId}`,
          agent: item.agent,
          direction: item.direction,
          amount: `${item.amount.toFixed(2)} USDC`,
          status,
          category: agentRequest.status === "declined" ? "refunded" : "pending",
          href: `/app/exchanges/transaction?id=${item.id}`,
          isDemo: true,
        }
      }
      return {
        key: item.id,
        exchangeId: `#${item.exchangeId}`,
        agent: item.agent,
        direction: item.direction,
        amount: `${item.amount.toFixed(2)} USDC`,
        status: item.statusLabel,
        category: item.status,
        href: item.exchangeId === 1839 ? `/app/exchanges/settlement-protected?demo=${item.id}` : `/app/exchanges/transaction?id=${item.id}`,
        isDemo: true,
      }
    })
    const seenIds = new Set(demoRows.map((row) => row.exchangeId.slice(1)))
    const liveRows: HistoryEntry[] = (exchanges.data ?? [])
      .filter((item) => !seenIds.has(String(item.exchange_id)))
      .map((item) => ({
        key: String(item.id),
        exchangeId: `#${item.exchange_id}`,
        agent: item.agent_name,
        direction: "Cash-out",
        amount: `${Number(item.usdc_amount).toFixed(2)} USDC`,
        status: item.status.replaceAll("_", " "),
        category: liveCategory(item.status),
        href: `/app/exchanges/transaction?id=${item.id}`,
      }))
    return [...demoRows, ...liveRows]
  }, [agentRequest.status, dispute.dispute?.status, exchanges.data])

  const filteredRows = allRows.filter((row) => {
    const matchesFilter = filter === "all" || row.category === filter
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || `${row.exchangeId} ${row.agent} ${row.direction} ${row.status}`.toLowerCase().includes(query)
    return matchesFilter && matchesSearch
  })

  const counts = {
    completed: allRows.filter((row) => row.category === "completed").length,
    pending: allRows.filter((row) => row.category === "pending").length,
    refunded: allRows.filter((row) => row.category === "refunded").length,
  }

  return (
    <div className="mx-auto max-w-6xl">
      <MobilePageHeader title="Transaction history" />
      <div className="hidden items-center justify-between md:flex">
        <Text size="sm" muted>Home / <span className="text-foreground">Transaction history</span></Text>
        <Button size="default" className="rounded-full" render={<Link href="/app/agents/find">New Exchange</Link>} />
      </div>
      <h1 className="mt-4 text-2xl font-semibold md:hidden">Transaction history</h1>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
        <section>
          <div className="rounded-2xl bg-white p-4">
            <div className="flex flex-wrap gap-2">
              {(["all", "pending", "completed", "refunded"] as const).map((value) => (
                <FilterPill key={value} label={value[0].toUpperCase() + value.slice(1)} active={filter === value} onClick={() => setFilter(value)} />
              ))}
            </div>
            <label className="mt-4 flex items-center gap-2 rounded-lg bg-zinc-50 px-3 py-2">
              <Search className="size-4 text-muted-foreground" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search request ID or agent" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
            </label>
          </div>

          {exchanges.isError && <div className="mt-4"><ErrorBanner title="Live history unavailable" text="Showing the demo transaction history. Retry to load live exchanges." /></div>}
          {exchanges.isLoading && <LoadingState label="Loading live transactions..." />}

          {filteredRows.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-white p-5"><EmptyState title="No transactions found" description="Try another search or status filter." /></div>
          ) : (
            <div className="mt-3 space-y-3">
              {filteredRows.map((row) => (
                <Link key={row.key} href={row.href} className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-4 transition-colors hover:bg-zinc-50">
                  <div className="min-w-0">
                    <Text size="sm" weight="medium">{row.exchangeId} · {row.agent}</Text>
                    <Text size="sm" muted>{row.direction} · {row.amount}{row.isDemo ? " · Demo" : ""}</Text>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Text size="xs" className={row.category === "completed" ? "text-lime-700" : row.category === "refunded" ? "text-lime-700" : "text-amber-700"}>{row.status}</Text>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl bg-white p-5">
            <Text weight="semibold">Every request, one record</Text>
            <Text size="sm" muted className="mt-2">Open a transaction to see request progress, escrow funding, dispute history, and the final Testnet transaction reference.</Text>
            <div className="mt-4 divide-y divide-border">
              <DetailSummary label="Completed" value={counts.completed} />
              <DetailSummary label="Pending" value={counts.pending} />
              <DetailSummary label="Refunded" value={counts.refunded} />
            </div>
            <Button variant="outline" className="mt-4 w-full rounded-full" disabled={exchanges.isFetching} onClick={() => exchanges.refetch()}>
              <RefreshCw className={`size-4 ${exchanges.isFetching ? "animate-spin" : ""}`} />Refresh history
            </Button>
          </section>
          <Text size="xs" muted>Demo entries are sample data; live entries come from the exchange API.</Text>
        </aside>
      </div>
    </div>
  )
}

function DetailSummary({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  )
}
