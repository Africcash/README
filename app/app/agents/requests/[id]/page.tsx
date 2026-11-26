"use client"

import { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { DetailRow } from "@/components/layouts/app/detail-row"
import { ErrorBanner } from "@/components/layouts/app/error-banner"
import { MobilePageHeader } from "@/components/layouts/app/mobile-page-header"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { mockAgentLiquidity, mockAgentRequest } from "@/lib/mock-agent-data"
import { updateMockExchange, type MockAgentRequestStatus } from "@/lib/mock-exchange-flow"
import { useMockAgentRequest } from "@/lib/use-mock-agent-request"
import { getErrorMessage } from "@/lib/api/error"

const requestAmount = mockAgentRequest.usdcAmount
const availableAfter = mockAgentLiquidity.availableCashOutUsdc - requestAmount
const committedAfter = mockAgentLiquidity.committedCash / mockAgentLiquidity.exchangeRate + requestAmount

export default function ReviewAgentRequestPage() {
  const params = useParams<{ id: string }>()
  const requestId = Number(params.id)
  const request = useMockAgentRequest()
  const [actionError, setActionError] = useState("")
  const status = request.status
  const storageError = actionError || request.error

  if (requestId !== mockAgentRequest.id) {
    return <ErrorBanner title="Request not found" text="This demo request is no longer available." />
  }

  function respond(nextStatus: Exclude<MockAgentRequestStatus, "pending">) {
    try {
      request.updateStatus(nextStatus)
      updateMockExchange("demo-1852", { status: nextStatus === "accepted" ? "accepted" : "cancelled" })
      setActionError("")
    } catch (error) {
      setActionError(getErrorMessage(error))
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <MobilePageHeader title="Accept agent request" />
      <Text size="sm" muted className="hidden md:block">Agents / <span className="text-foreground">Accept agent request</span></Text>
      <h1 className="mt-4 text-2xl font-semibold">Review request #{mockAgentRequest.id}</h1>
      <div className={`mt-4 rounded-lg px-4 py-3 text-sm ${status === "pending" ? "bg-amber-50 text-amber-800" : status === "accepted" ? "bg-lime-50 text-lime-800" : "bg-zinc-100 text-zinc-700"}`}>
        {status === "pending" ? "Agent view · Awaiting your acceptance" : status === "accepted" ? "Accepted · Capacity reserved" : "Request declined"}
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.8fr)]">
        <div>
          <section className="rounded-2xl bg-white p-5">
            <DetailRow label="Customer" value={mockAgentRequest.customer} />
            <DetailRow label="Requested amount" value={`${requestAmount} USDC`} />
            <DetailRow label="Simulated cash to give" value={`₦${mockAgentRequest.fiatAmount.toLocaleString("en-NG")}`} />
            <DetailRow label="Location" value={mockAgentRequest.location} />
            <DetailRow label="Expires in" value="04:59" />
          </section>

          {storageError && <div className="mt-4"><ErrorBanner title="Couldn't save request status" text={storageError} /></div>}

          {status === "pending" ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Button size="lg" className="rounded-full" onClick={() => respond("accepted")}>Accept &amp; reserve capacity</Button>
              <Button size="lg" variant="outline" className="rounded-full" onClick={() => respond("declined")}>Decline request</Button>
            </div>
          ) : (
            <Button size="lg" className="mt-4 w-full rounded-full" render={<Link href="/app/home">Back to dashboard</Link>} />
          )}
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl bg-white p-5">
            <Text weight="semibold">Capacity reservation</Text>
            <DetailRow label="Available now" value={`${mockAgentLiquidity.availableCashOutUsdc} USDC`} />
            <DetailRow label="This reservation" value={`−${requestAmount} USDC`} />
            <DetailRow label="Available after" value={`${availableAfter} USDC`} valueColor="#7657FF" />
            <DetailRow label="Committed after" value={`${committedAfter.toLocaleString("en-NG")} USDC`} />
          </section>
          <Text size="sm" muted>
            Acceptance reserves ₦{mockAgentRequest.fiatAmount.toLocaleString("en-NG")} automatically. If your capacity changes before acceptance, the request should be rejected without reserving funds.
          </Text>
          <p className="rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-800">Customer funds are not locked yet. This sample request is demo-only.</p>
        </aside>
      </div>
    </div>
  )
}
