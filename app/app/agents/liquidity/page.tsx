"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { LoadingState } from "@/components/layouts/app/loading-state"
import { MobilePageHeader } from "@/components/layouts/app/mobile-page-header"
import { QueryErrorState } from "@/components/layouts/app/query-error-state"
import { Text } from "@/components/ui/text"
import { useAgentLiquidity, useMyAgentProfile, usePatchAgentLiquidity, usePatchMyAgentProfile } from "@/lib/api/hooks/use-agents"
import { getErrorMessage } from "@/lib/api/error"
import { mockAgentLiquidity } from "@/lib/mock-agent-data"

export default function ManageLiquidityPage() {
  const profile = useMyAgentProfile()
  const liquidity = useAgentLiquidity(profile.data !== undefined)
  const patchLiquidity = usePatchAgentLiquidity()
  const updateProfile = usePatchMyAgentProfile()
  const [cashRegistered, setCashRegistered] = useState(String(mockAgentLiquidity.cashRegistered))
  const [simulatedUsdc, setSimulatedUsdc] = useState(String(mockAgentLiquidity.simulatedUsdc))
  const [cashOutCapacity, setCashOutCapacity] = useState(String(mockAgentLiquidity.availableCashOutUsdc))
  const [cashInCapacity, setCashInCapacity] = useState("1200")
  const [saved, setSaved] = useState(false)

  if (profile.isLoading) return <LoadingState label="Loading agent profile..." />
  if (profile.isError || !profile.data) {
    return <QueryErrorState error={profile.error} onRetry={() => profile.refetch()} title="Couldn't load your agent profile" />
  }

  const available = profile.data.is_available ?? true
  const liveAvailable = liquidity.data?.available_liquidity_usdc
  const liveCommitted = liquidity.data?.committed_liquidity_usdc
  const liveTotal = liquidity.data?.total_liquidity_usdc
  const liveEffective = liquidity.data?.effective_max_usdc_amount

  function saveLiquidity() {
    patchLiquidity.mutate(
      {
        available_liquidity_usdc: String(Number(simulatedUsdc.replaceAll(",", "") || 0)),
        available_services: ["CASH_IN", "CASH_OUT"],
        is_available: available,
        note: "Liquidity updated from the agent dashboard",
      },
      { onSuccess: () => setSaved(true) }
    )
  }

  return (
    <div className="mx-auto max-w-5xl">
      <MobilePageHeader title="Manage liquidity" />
      <Text size="sm" muted className="hidden md:block">Agents / <span className="text-foreground">Manage liquidity</span></Text>
      <h1 className="mt-4 text-2xl font-semibold">Manage liquidity</h1>

      <div className={`mt-4 rounded-lg px-4 py-3 text-sm ${available ? "bg-lime-50 text-lime-800" : "bg-amber-50 text-amber-800"}`}>
        Cash-in {available ? "enabled" : "paused"} · Cash-out {available ? "enabled" : "paused"}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
        <section className="rounded-2xl bg-white p-5 md:p-6">
          <Text weight="semibold">Liquidity available for requests</Text>
          <label className="mt-4 block text-sm text-muted-foreground" htmlFor="cash-registered">Cash registered (NGN)</label>
          <input id="cash-registered" inputMode="numeric" value={cashRegistered} onChange={(event) => { setCashRegistered(event.target.value); setSaved(false) }} className="mt-2 w-full rounded-lg border border-border px-3 py-3 text-sm" />
          <label className="mt-4 block text-sm text-muted-foreground" htmlFor="simulated-usdc">Simulated USDC registered</label>
          <input id="simulated-usdc" inputMode="decimal" value={simulatedUsdc} onChange={(event) => { setSimulatedUsdc(event.target.value); setSaved(false) }} className="mt-2 w-full rounded-lg border border-border px-3 py-3 text-sm" />

          <Text size="sm" weight="medium" className="mt-5">Supported transaction types</Text>
          <div className="mt-2 flex gap-2">
            <span className="rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-700">Cash-in</span>
            <span className="rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-700">Cash-out</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="text-sm text-muted-foreground" htmlFor="cash-out-capacity">
              Cash-out capacity (USDC)
              <input id="cash-out-capacity" type="number" min="0" value={cashOutCapacity} onChange={(event) => { setCashOutCapacity(event.target.value); setSaved(false) }} className="mt-2 w-full rounded-lg border border-border px-3 py-2 text-foreground" />
            </label>
            <label className="text-sm text-muted-foreground" htmlFor="cash-in-capacity">
              Cash-in capacity (USDC)
              <input id="cash-in-capacity" type="number" min="0" value={cashInCapacity} onChange={(event) => { setCashInCapacity(event.target.value); setSaved(false) }} className="mt-2 w-full rounded-lg border border-border px-3 py-2 text-foreground" />
            </label>
          </div>

          {saved && <p role="status" className="mt-4 text-sm text-lime-800">Liquidity settings saved for this demo.</p>}
          <Button className="mt-5 w-full rounded-full" onClick={saveLiquidity}>Save liquidity</Button>
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl bg-white p-5">
            <Text weight="semibold">Cash liquidity</Text>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Total USDC</dt><dd>{liveTotal ? Number(liveTotal).toLocaleString("en-NG") : Number(cashRegistered.replaceAll(",", "") || 0).toLocaleString("en-NG")} USDC</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Committed USDC</dt><dd>{liveCommitted ? Number(liveCommitted).toLocaleString("en-NG") : "0"} USDC</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Available USDC</dt><dd className="text-violet-700">{liveAvailable ? Number(liveAvailable).toLocaleString("en-NG") : cashOutCapacity} USDC</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Effective max USDC</dt><dd>{liveEffective ? Number(liveEffective).toLocaleString("en-NG") : Number(simulatedUsdc.replaceAll(",", "") || 0).toLocaleString()} USDC</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Cash-in capacity</dt><dd>{Number(cashInCapacity || 0).toLocaleString("en-NG")} USDC</dd></div>
            </dl>
          </section>

          <Button
            variant={available ? "outline" : "default"}
            className="w-full rounded-full"
            disabled={updateProfile.isPending}
            onClick={() => updateProfile.mutate({ is_available: !available })}
          >
            {updateProfile.isPending ? "Updating..." : available ? "Pause new requests" : "Resume new requests"}
          </Button>
          {updateProfile.isError && <ErrorBanner title="Couldn't update availability" text={getErrorMessage(updateProfile.error)} />}
          <Text size="xs" muted>Cash and USDC figures are sample data; request availability is synced to your agent profile.</Text>
        </div>
      </div>
    </div>
  )
}
