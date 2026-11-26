import { readMockExchange, updateMockExchange } from "@/lib/mock-exchange-flow"

export type MockDisputeOutcome = "refund" | "settle"

export type MockDispute = {
  id: string
  exchangeId: string
  caseId: string
  reason: string
  details: string
  evidence: string
  status: "under-review" | "resolved"
  outcome?: MockDisputeOutcome
  rationale?: string
  resolutionReference?: string
}

const STORAGE_PREFIX = "africcash-demo-dispute:"
const sampleDispute: MockDispute = {
  id: "demo-1847",
  exchangeId: "1847",
  caseId: "DSP-028",
  reason: "Cash not received",
  details: "The agent did not complete the simulated cash handover. I have not confirmed receipt.",
  evidence: "conversation-1847.pdf",
  status: "under-review",
}

function isMockDispute(value: unknown): value is MockDispute {
  if (!value || typeof value !== "object") return false
  const candidate = value as Partial<MockDispute>
  return (
    typeof candidate.id === "string" &&
    typeof candidate.exchangeId === "string" &&
    typeof candidate.caseId === "string" &&
    typeof candidate.reason === "string" &&
    typeof candidate.details === "string" &&
    typeof candidate.evidence === "string" &&
    (candidate.status === "under-review" || candidate.status === "resolved")
  )
}

export function readMockDispute(id: string): MockDispute | null {
  const saved = window.localStorage.getItem(`${STORAGE_PREFIX}${id}`)
  if (saved) {
    const parsed: unknown = JSON.parse(saved)
    if (!isMockDispute(parsed)) throw new Error("Saved demo dispute data is invalid.")
    return parsed
  }
  return id === sampleDispute.id ? sampleDispute : null
}

export function createMockDispute(id: string, reason: string, details: string, evidence: string) {
  const exchange = readMockExchange(id)
  if (!exchange) throw new Error("Demo exchange was not found.")
  updateMockExchange(id, { status: "funded" })
  const suffix = String(exchange.exchangeId).slice(-3).padStart(3, "0")
  const dispute: MockDispute = {
    id,
    exchangeId: String(exchange.exchangeId),
    caseId: id === sampleDispute.id ? sampleDispute.caseId : `DSP-${suffix}`,
    reason,
    details,
    evidence,
    status: "under-review",
  }
  saveMockDispute(dispute)
  return dispute
}

export function saveMockDispute(dispute: MockDispute) {
  window.localStorage.setItem(`${STORAGE_PREFIX}${dispute.id}`, JSON.stringify(dispute))
}

export function updateMockDispute(id: string, patch: Partial<MockDispute>) {
  const dispute = readMockDispute(id)
  if (!dispute) throw new Error("Demo dispute was not found.")
  const updated = { ...dispute, ...patch }
  saveMockDispute(updated)
  return updated
}
