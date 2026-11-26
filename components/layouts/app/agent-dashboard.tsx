"use client"

import Link from "next/link"
import { ArrowDownToLine, ArrowUpFromLine, CircleAlert } from "lucide-react"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { Text } from "@/components/ui/text"
import { Button } from "@/components/ui/button"
import { useAgentLiquidity, useMyAgentProfile } from "@/lib/api/hooks/use-agents"
import { mockAgentLiquidity, mockAgentRequest } from "@/lib/mock-agent-data"
import { getErrorMessage } from "@/lib/api/error"
import { useMockAgentRequest } from "@/lib/use-mock-agent-request"

const money = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 })

export function AgentDashboard() {
  const profile = useMyAgentProfile()
  const liquidity = useAgentLiquidity(profile.data !== undefined)
  const available = profile.data?.is_available ?? true
  const request = useMockAgentRequest()
  const requestStatus = request.status
  const availableLiquidity = liquidity.data?.available_liquidity_usdc
  const committedLiquidity = liquidity.data?.committed_liquidity_usdc
  const totalLiquidity = liquidity.data?.total_liquidity_usdc
  const effectiveCapacity = liquidity.data?.effective_max_usdc_amount

  return (
    <div className="mx-auto max-w-6xl">
      <Text size="sm" muted>Home / <span className="text-foreground">Dashboard</span></Text>
      <h1 className="mt-5 text-2xl font-semibold">Agent overview</h1>

      <div className={`mt-4 rounded-lg px-4 py-3 text-sm ${available ? "bg-lime-50 text-lime-800" : "bg-amber-50 text-amber-800"}`}>
        {available ? "Available for cash-in and cash-out" : "Requests are paused"}
      </div>

      {profile.isError && (
        <div className="mt-4">
          <ErrorBanner title="Couldn't load your agent profile" text={getErrorMessage(profile.error)} />
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
        <div className="space-y-4">
          <section className="rounded-2xl bg-[#7657FF] p-6 text-white">
            <Text size="sm" className="text-white/75">Available cash for cash-out</Text>
            <p className="mt-2 text-3xl font-semibold">
              {effectiveCapacity ? Number(effectiveCapacity).toLocaleString("en-NG") : money.format(mockAgentLiquidity.availableCashOutUsdc)} USDC
            </p>
            <Text size="sm" className="mt-2 text-white/75">
              Available liquidity · {availableLiquidity ? Number(availableLiquidity).toLocaleString("en-NG") : mockAgentLiquidity.availableCashOutUsdc} USDC
            </Text>
          </section>

          <section className="rounded-2xl bg-white p-5">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Committed USDC</dt><dd>{committedLiquidity ? Number(committedLiquidity).toLocaleString("en-NG") : mockAgentLiquidity.committedCash} USDC</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Total registered USDC</dt><dd>{totalLiquidity ? Number(totalLiquidity).toLocaleString("en-NG") : mockAgentLiquidity.cashRegistered} USDC</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Available USDC</dt><dd>{availableLiquidity ? Number(availableLiquidity).toLocaleString("en-NG") : mockAgentLiquidity.simulatedUsdc} USDC</dd></div>
            </dl>
            <Button className="mt-5 w-full rounded-full" render={<Link href="/app/agents/liquidity">Manage liquidity</Link>} />
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-2xl bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Text weight="semibold">{requestStatus === "pending" ? "New request" : requestStatus === "accepted" ? "Request accepted" : "Request declined"} · #{mockAgentRequest.id}</Text>
                <Text size="sm" muted className="mt-2">{mockAgentRequest.type} · {mockAgentRequest.customer}</Text>
              </div>
              <CircleAlert className="size-5 text-amber-500" />
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Customer sends</dt><dd>{mockAgentRequest.usdcAmount} USDC</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Cash to prepare</dt><dd>₦{money.format(mockAgentRequest.fiatAmount)}</dd></div>
            </dl>
            <p className="mt-4 rounded-lg bg-lime-50 px-3 py-2 text-xs text-lime-800">
              Fits your {effectiveCapacity ? Number(effectiveCapacity).toLocaleString("en-NG") : mockAgentLiquidity.availableCashOutUsdc} USDC cash-out capacity
            </p>
            {request.error && <div className="mt-4"><ErrorBanner title="Couldn't load request status" text={request.error} /></div>}
            <Button className="mt-4 w-full rounded-full" render={<Link href={`/app/agents/requests/${mockAgentRequest.id}`}>{requestStatus === "pending" ? "Review request" : "View request"}</Link>} />
          </section>

          <section className="rounded-2xl bg-white p-5">
            <Text weight="semibold">Quick actions</Text>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button variant="outline" className="rounded-full" render={<Link href="/app/agents/liquidity"><ArrowDownToLine />Cash-in</Link>} />
              <Button variant="outline" className="rounded-full" render={<Link href="/app/agents/liquidity"><ArrowUpFromLine />Cash-out</Link>} />
            </div>
          </section>
        </div>
      </div>
      <Text size="xs" muted className="mt-4">Liquidity balances and sample requests shown here are demo data.</Text>
    </div>
  )
}
