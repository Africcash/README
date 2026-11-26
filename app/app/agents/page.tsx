"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Search } from "lucide-react"
import { AvatarComp } from "@/components/layouts/app/avatar-comp"
import { EmptyState } from "@/components/layouts/app/empty-state"
import { FilterPill } from "@/components/layouts/app/filter-pill"
import { LoadingState } from "@/components/layouts/app/loading-state"
import { QueryErrorState } from "@/components/layouts/app/query-error-state"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { useAgents } from "@/lib/api/hooks/use-agents"
import { mockAgentDirectory } from "@/lib/mock-agent-data"
import { Appimages } from "@/components/reuseables/app_images"

type Filter = "all" | "verified" | "available"
const money = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 })

export default function AgentsDiscoveryPage() {
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<Filter>("all")
  const [amount, setAmount] = useState("500")

  const agents = useAgents({
    search: search || undefined,
    amount: amount || undefined,
    transaction_type: "CASH_OUT",
    verified: filter === "verified" ? true : undefined,
    available: filter === "available" ? true : undefined,
  })

  const listedAgents = useMemo(() => {
    const query = search.trim().toLowerCase()
    return (agents.data ?? []).filter((agent) => {
      if (filter === "available" && agent.is_available === false) return false
      return !query || `${agent.name} ${agent.city} ${agent.country}`.toLowerCase().includes(query)
    })
  }, [agents.data, filter, search])

  const capacityFor = (name: string) => mockAgentDirectory.find((item) => item.name === name)
  const numericAmount = Number(amount) || 0
  const eligibleCount = listedAgents.filter((agent) => {
    const capacity = capacityFor(agent.name)
    return capacity?.available && capacity.cashOutCapacity >= numericAmount
  }).length

  return (
    <div className="mx-auto max-w-6xl">
      <Text size="sm" muted>Home / <span className="text-foreground">Agents</span></Text>
      <h1 className="mt-4 text-2xl font-semibold">Find an eligible agent</h1>

      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-3">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by agent or location"
          className="min-w-40 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          aria-label="Search agents by name or location"
        />
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Cash-out USDC
          <input
            type="number"
            min="1"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="w-24 rounded-md border border-border px-2 py-1 text-foreground"
            aria-label="Cash-out amount in USDC"
          />
        </label>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.8fr)]">
        <section>
          <div className="flex flex-wrap gap-2">
            <FilterPill label="All Agents" active={filter === "all"} onClick={() => setFilter("all")} />
            <FilterPill label="Available Now" active={filter === "available"} onClick={() => setFilter("available")} />
            <FilterPill label="Verified Only" active={filter === "verified"} onClick={() => setFilter("verified")} />
          </div>
          <Text size="sm" muted className="mt-4">{eligibleCount} eligible agents nearby</Text>

          <div className="mt-3 rounded-2xl bg-white px-5">
            {agents.isLoading ? (
              <LoadingState label="Searching agents..." />
            ) : agents.isError ? (
              <QueryErrorState error={agents.error} onRetry={() => agents.refetch()} />
            ) : listedAgents.length > 0 ? (
              <div className="divide-y divide-border">
                {listedAgents.map((agent) => {
                  const capacity = capacityFor(agent.name)
                  const isEligible = Boolean(capacity?.available && capacity.cashOutCapacity >= numericAmount)
                  return (
                    <Link key={agent.id} href={`/app/agents/${agent.id}`} className="flex flex-wrap items-center justify-between gap-4 py-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <AvatarComp src={agent.avatar_url || Appimages.agentAvatarPlaceholder} alt={agent.name} size="small" />
                        <div className="min-w-0">
                          <Text weight="medium">{agent.name}</Text>
                          <Text size="sm" muted>{capacity?.distance ?? `${agent.city}, ${agent.country}`} · {agent.is_verified ? "Verified" : "Unverified"}</Text>
                          <Text size="sm" muted>Supported requests: Cash-in · Cash-out</Text>
                        </div>
                      </div>
                      <div className="text-right">
                        <Text size="sm" weight="semibold">{capacity ? `${money.format(capacity.cashOutCapacity)} USDC` : "Not listed"}</Text>
                        <Text size="xs" className={capacity ? isEligible ? "text-lime-700" : "text-amber-700" : "text-muted-foreground"}>
                          {capacity ? isEligible ? "Eligible" : "Capacity too low" : "Capacity unavailable"}
                        </Text>
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <EmptyState title="No agents found" description="Try a different name, location, or filter." />
            )}
          </div>
          {listedAgents[0] && (
            <Button size="lg" className="mt-4 w-full rounded-full" render={<Link href={`/app/agents/${listedAgents[0].id}`}>View {listedAgents[0].name}</Link>} />
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl bg-violet-50 p-5 text-violet-900">
            <Text weight="semibold">Choose an agent with enough capacity</Text>
            <Text size="sm" className="mt-2">Cash-out capacity uses available cash. Cash-in capacity uses available simulated USDC.</Text>
          </div>
          <div className="rounded-2xl bg-white p-5">
            <Text weight="semibold">Capacity matches</Text>
            <Text size="sm" muted className="mt-2">{eligibleCount} agents can cover a {money.format(numericAmount)} USDC request.</Text>
            <Text size="xs" muted className="mt-3">Capacity figures are demo data until a liquidity API is available.</Text>
          </div>
          <Link href="/app/home" className="block rounded-full border border-border bg-white px-4 py-3 text-center text-sm">Back to dashboard</Link>
        </aside>
      </div>
    </div>
  )
}
