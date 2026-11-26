export const mockAgentLiquidity = {
  cashRegistered: 1_508_000,
  committedCash: 301_600,
  simulatedUsdc: 1_500,
  availableCashOutUsdc: 800,
  exchangeRate: 1_508,
}

export const mockAgentRequest = {
  id: 1852,
  customer: "Dean D.",
  type: "Cash-out",
  usdcAmount: 200,
  fiatAmount: 301_600,
  location: "Ikeja Market Plaza",
}

export const mockAgentDirectory = [
  {
    name: "Mama Chidi POS Hub",
    location: "Ikeja Market, Lagos",
    cashOutCapacity: 800,
    cashInCapacity: 1_200,
    distance: "2 km away",
    available: true,
  },
  {
    name: "Ikeja Market Plaza",
    location: "Ikeja, Lagos",
    cashOutCapacity: 600,
    cashInCapacity: 900,
    distance: "8 km away",
    available: true,
  },
  {
    name: "Kofi Express",
    location: "Yaba, Lagos",
    cashOutCapacity: 350,
    cashInCapacity: 700,
    distance: "20 km away",
    available: true,
  },
]
