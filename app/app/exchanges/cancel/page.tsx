"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { DetailRow } from "@/components/layouts/app/detail-row"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { LoadingState } from "@/components/layouts/app/loading-state"
import { MobilePageHeader } from "@/components/layouts/app/mobile-page-header"
import { QueryErrorState } from "@/components/layouts/app/query-error-state"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { getErrorMessage } from "@/lib/api/error"
import { useCancelExchange, useExchange } from "@/lib/api/hooks/use-exchanges"
import { updateMockExchange } from "@/lib/mock-exchange-flow"
import { useMockExchange } from "@/lib/use-mock-exchange"

export default function CancelExchangePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const demoId = searchParams.get("demo") ?? ""
  const isDemo = demoId.startsWith("demo-")
  const rawId = searchParams.get("id")
  const id = rawId ? Number(rawId) : Number.NaN
  const exchange = useExchange(id, !isDemo && Number.isFinite(id))
  const cancelExchange = useCancelExchange(id)
  const demoState = useMockExchange(isDemo ? demoId : "")
  const demo = demoState.exchange
  const [actionError, setActionError] = useState("")
  const demoError = actionError || demoState.error

  if (isDemo && demoError) return <ErrorBanner title="Couldn't load demo request" text={demoError} />
  if (isDemo && demoState.isLoading) return <LoadingState label="Loading request..." />
  if (isDemo && !demo) return <ErrorBanner title="Demo request not found" text="Return to your exchange history and open a valid request." />
  if (!isDemo && !Number.isFinite(id)) return <ErrorBanner title="No request selected" text="Select a request from your exchange history." />
  if (!isDemo && exchange.isLoading) return <LoadingState label="Loading exchange..." />
  if (!isDemo && (exchange.isError || !exchange.data)) {
    return <QueryErrorState error={exchange.error} onRetry={() => exchange.refetch()} title="Couldn't load this exchange" />
  }

  const live = !isDemo ? exchange.data : undefined
  const amount = demo?.usdcAmount ?? Number(live?.usdc_amount ?? 0)
  const exchangeId = demo?.exchangeId ?? live?.exchange_id
  const wallet = live?.user_address ? `${live.user_address.slice(0, 5)}…${live.user_address.slice(-5)}` : "GC7J…3P9FA"

  function keepRequest() {
    router.push(demo ? `/app/exchanges/transaction?id=${demo.id}` : `/app/exchanges/transaction?id=${id}`)
  }

  function confirmCancellation() {
    if (demo) {
      try {
        updateMockExchange(demo.id, { status: "cancelled" })
        router.push(`/app/exchanges/cancelled?demo=${demo.id}`)
      } catch (error) {
        setActionError(getErrorMessage(error))
      }
      return
    }
    cancelExchange.mutate(undefined, {
      onSuccess: () => router.push(`/app/exchanges/cancelled?id=${id}`),
    })
  }

  return (
    <div className="mx-auto max-w-5xl">
      <MobilePageHeader title="Cancel & refund" />
      <Text size="sm" muted className="hidden md:block">Exchanges / <span className="text-foreground">Cancel &amp; refund</span></Text>
      <h1 className="mt-4 text-2xl font-semibold">Cancel request #{exchangeId}</h1>
      <div className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">Eligible cancellation · No handover confirmed</div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.8fr)]">
        <div>
          <section className="rounded-2xl bg-white p-5">
            <Text weight="semibold">Return the locked funds to your wallet?</Text>
            <DetailRow label="Escrow principal" value={`${amount.toFixed(2)} USDC`} />
            <DetailRow label="Refund destination" value={wallet} />
            <DetailRow label="Reason" value={live?.cancellation_reason || "Agent unavailable"} />
            <Text size="sm" muted className="mt-3">A cancellation must be confirmed before the refund is complete.</Text>
          </section>

          {(cancelExchange.isError || demoError) && (
            <div className="mt-4">
              <ErrorBanner title="Couldn't cancel request" text={demoError || getErrorMessage(cancelExchange.error)} />
            </div>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Button size="lg" className="rounded-full" disabled={cancelExchange.isPending} onClick={confirmCancellation}>
              {cancelExchange.isPending ? "Cancelling..." : isDemo ? "Sign cancellation & refund · Demo" : "Sign cancellation & refund"}
            </Button>
            <Button size="lg" variant="outline" className="rounded-full" onClick={keepRequest}>Keep request</Button>
          </div>
        </div>

        <aside className="rounded-2xl bg-white p-5">
          <Text weight="semibold">Cancellation steps</Text>
          <ol className="mt-4 list-inside list-decimal space-y-3 text-sm text-muted-foreground">
            <li>Sign the eligible cancellation</li>
            <li>Wait for network confirmation</li>
            <li>Refund {amount.toFixed(2)} USDC to the sender</li>
            <li>Release any committed agent capacity</li>
          </ol>
          {isDemo && <p className="mt-4 rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-800">This sample cancellation does not submit a blockchain transaction.</p>}
        </aside>
      </div>
    </div>
  )
}
