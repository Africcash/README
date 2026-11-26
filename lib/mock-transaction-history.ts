export type MockHistoryStatus = "pending" | "completed" | "refunded"

export const mockTransactionHistory = [
  {
    id: "demo-1847",
    exchangeId: 1847,
    agent: "Mama Chidi POS Hub",
    direction: "Cash-out",
    amount: 500,
    status: "refunded" as const,
    statusLabel: "Refunded · Resolved dispute",
  },
  {
    id: "demo-1852",
    exchangeId: 1852,
    agent: "Dean O.",
    direction: "Cash-out",
    amount: 200,
    status: "pending" as const,
    statusLabel: "Pending · Awaiting signature",
  },
  {
    id: "demo-1839",
    exchangeId: 1839,
    agent: "Kofi Express",
    direction: "Cash-out",
    amount: 200,
    status: "completed" as const,
    statusLabel: "Completed",
  },
  {
    id: "demo-1836",
    exchangeId: 1836,
    agent: "Mama Chidi POS Hub",
    direction: "Cash-in",
    amount: 200,
    status: "completed" as const,
    statusLabel: "Completed",
  },
]
