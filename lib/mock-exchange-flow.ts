import { mockAgentRequest } from "@/lib/mock-agent-data"

export type MockExchangeStatus = "pending-agent" | "accepted" | "funded" | "released" | "cancelled"

export type MockExchangeFlow = {
  id: string
  exchangeId: number
  direction: "cash-in" | "cash-out"
  status: MockExchangeStatus
  customer: string
  agentName: string
  location: string
  usdcAmount: number
  fiatAmount: number
  fiatCurrency: string
}

export type MockAgentRequestStatus = "pending" | "accepted" | "declined"

const DEMO_EXCHANGE_KEY_PREFIX = "africcash-demo-exchange:"
const DEMO_AGENT_REQUEST_KEY = "africcash-demo-agent-request"

const sampleExchange: MockExchangeFlow = {
  id: "demo-1847",
  exchangeId: 1847,
  direction: "cash-out",
  status: "pending-agent",
  customer: "Dean D.",
  agentName: "Mama Chidi POS Hub",
  location: "Ikeja Market Plaza",
  usdcAmount: 500,
  fiatAmount: 754_000,
  fiatCurrency: "NGN",
}

const sampleExchanges: MockExchangeFlow[] = [
  sampleExchange,
  {
    ...sampleExchange,
    id: "demo-1852",
    exchangeId: 1852,
    status: "pending-agent",
    usdcAmount: 200,
    fiatAmount: 301_600,
  },
  {
    ...sampleExchange,
    id: "demo-1839",
    exchangeId: 1839,
    agentName: "Kofi Express",
    status: "released",
    usdcAmount: 200,
    fiatAmount: 301_600,
  },
  {
    ...sampleExchange,
    id: "demo-1836",
    exchangeId: 1836,
    direction: "cash-in",
    status: "released",
    usdcAmount: 200,
    fiatAmount: 301_600,
  },
]

function isMockExchange(value: unknown): value is MockExchangeFlow {
  if (!value || typeof value !== "object") return false
  const candidate = value as Partial<MockExchangeFlow>
  return (
    typeof candidate.id === "string" &&
    typeof candidate.exchangeId === "number" &&
    (candidate.direction === "cash-in" || candidate.direction === "cash-out") &&
    ["pending-agent", "accepted", "funded", "released", "cancelled"].includes(candidate.status ?? "") &&
    typeof candidate.customer === "string" &&
    typeof candidate.agentName === "string" &&
    typeof candidate.location === "string" &&
    typeof candidate.usdcAmount === "number" &&
    typeof candidate.fiatAmount === "number" &&
    typeof candidate.fiatCurrency === "string"
  )
}

export function readMockExchange(id: string): MockExchangeFlow | null {
  const saved = window.localStorage.getItem(`${DEMO_EXCHANGE_KEY_PREFIX}${id}`)
  if (saved) {
    const parsed: unknown = JSON.parse(saved)
    if (!isMockExchange(parsed)) throw new Error("Saved demo exchange data is invalid.")
    if (parsed.id === id) return parsed
  }
  return sampleExchanges.find((exchange) => exchange.id === id) ?? null
}

export function saveMockExchange(exchange: MockExchangeFlow) {
  window.localStorage.setItem(`${DEMO_EXCHANGE_KEY_PREFIX}${exchange.id}`, JSON.stringify(exchange))
}

export function updateMockExchange(id: string, patch: Partial<MockExchangeFlow>) {
  const exchange = readMockExchange(id)
  if (!exchange) throw new Error("Demo exchange was not found.")
  const updated = { ...exchange, ...patch }
  saveMockExchange(updated)
  return updated
}

export function createMockCashInExchange(agentName: string, amountNgn: number): MockExchangeFlow {
  const exchange: MockExchangeFlow = {
    id: "demo-1848",
    exchangeId: 1848,
    direction: "cash-in",
    status: "pending-agent",
    customer: "Dean D.",
    agentName,
    location: mockAgentRequest.location,
    usdcAmount: Number((amountNgn / 1_508).toFixed(2)),
    fiatAmount: amountNgn,
    fiatCurrency: "NGN",
  }
  saveMockExchange(exchange)
  return exchange
}

export function readMockAgentRequest(): MockAgentRequestStatus {
  const saved = window.localStorage.getItem(DEMO_AGENT_REQUEST_KEY)
  if (!saved) return "pending"
  if (saved === "pending" || saved === "accepted" || saved === "declined") return saved
  throw new Error("Saved demo agent request status is invalid.")
}

export function saveMockAgentRequest(status: MockAgentRequestStatus) {
  window.localStorage.setItem(DEMO_AGENT_REQUEST_KEY, status)
}
