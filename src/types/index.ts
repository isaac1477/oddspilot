export type MarketCategory = string;

export type MarketStatus = 'active' | 'closing-soon' | 'resolved';

// `predict` is reserved for a future integration and not yet implemented.
export type MarketSource = 'polymarket' | 'demo' | 'mixed' | 'predict';

export interface MarketOutcome {
  id: string;
  label: string;
  probability: number;       // 0..1
  price: number;             // 0..1 in USDC terms
  volume24h: number;
  clobTokenId?: string;
}

export interface OddsPoint {
  t: number;   // timestamp (ms)
  prob: number; // 0..1
}

export interface OrderBookLevel {
  price: number;
  size: number;
}

export interface OrderBookData {
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  bestBid: number | null;
  bestAsk: number | null;
  spread: number | null;
  timestamp: number;
}

export interface MarketActivity {
  id: string;
  time: number;
  action: 'buy' | 'sell';
  outcome: string;
  shares: number;
  price: number;
  user: string;
}

export interface Market {
  id: string;
  slug: string;
  question: string;
  category: MarketCategory;
  status: MarketStatus;
  endsAt: number;
  liquidity: number;
  totalVolume: number;
  volume24h: number;
  outcomes: MarketOutcome[];
  oddsHistory: OddsPoint[];
  oddsHistoryEstimated?: boolean;
  recentActivity: MarketActivity[];
  description: string;
  resolutionSource: string;
  source: MarketSource;
  lastUpdated: number;
}

export type TradeSide = 'buy' | 'sell';

export interface SimTrade {
  id: string;
  marketId: string;
  marketQuestion: string;
  outcomeId: string;
  outcomeLabel: string;
  side: TradeSide;
  shares: number;
  price: number;        // price per share at trade time
  cost: number;         // total cost / proceeds
  timestamp: number;
  receiptSignature?: string; // Solana Devnet memo tx signature, if recorded
}

export interface SimPosition {
  id: string;
  marketId: string;
  marketQuestion: string;
  outcomeId: string;
  outcomeLabel: string;
  shares: number;
  avgPrice: number;
  openedAt: number;
}

export interface Portfolio {
  cashBalance: number;
  positions: SimPosition[];
  tradeHistory: SimTrade[];
}
