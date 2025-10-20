export const CRYPTO_SYMBOLS = [
  // Top 10 by Market Cap
  { symbol: 'BTC', yahooSymbol: 'BTC-USD', name: 'Bitcoin', coinGeckoId: 'bitcoin' },
  { symbol: 'ETH', yahooSymbol: 'ETH-USD', name: 'Ethereum', coinGeckoId: 'ethereum' },
  { symbol: 'USDT', yahooSymbol: 'USDT-USD', name: 'Tether', coinGeckoId: 'tether' },
  { symbol: 'BNB', yahooSymbol: 'BNB-USD', name: 'Binance Coin', coinGeckoId: 'binancecoin' },
  { symbol: 'SOL', yahooSymbol: 'SOL-USD', name: 'Solana', coinGeckoId: 'solana' },
  { symbol: 'USDC', yahooSymbol: 'USDC-USD', name: 'USD Coin', coinGeckoId: 'usd-coin' },
  { symbol: 'XRP', yahooSymbol: 'XRP-USD', name: 'Ripple', coinGeckoId: 'ripple' },
  { symbol: 'DOGE', yahooSymbol: 'DOGE-USD', name: 'Dogecoin', coinGeckoId: 'dogecoin' },
  { symbol: 'TRX', yahooSymbol: 'TRX-USD', name: 'TRON', coinGeckoId: 'tron' },
  { symbol: 'TON', yahooSymbol: 'TON11419-USD', name: 'Toncoin', coinGeckoId: 'the-open-network' },
  
  // Top 11-30
  { symbol: 'ADA', yahooSymbol: 'ADA-USD', name: 'Cardano', coinGeckoId: 'cardano' },
  { symbol: 'AVAX', yahooSymbol: 'AVAX-USD', name: 'Avalanche', coinGeckoId: 'avalanche-2' },
  { symbol: 'SHIB', yahooSymbol: 'SHIB-USD', name: 'Shiba Inu', coinGeckoId: 'shiba-inu' },
  { symbol: 'DOT', yahooSymbol: 'DOT-USD', name: 'Polkadot', coinGeckoId: 'polkadot' },
  { symbol: 'LINK', yahooSymbol: 'LINK-USD', name: 'Chainlink', coinGeckoId: 'chainlink' },
  { symbol: 'MATIC', yahooSymbol: 'MATIC-USD', name: 'Polygon', coinGeckoId: 'matic-network' },
  { symbol: 'UNI', yahooSymbol: 'UNI7083-USD', name: 'Uniswap', coinGeckoId: 'uniswap' },
  { symbol: 'LTC', yahooSymbol: 'LTC-USD', name: 'Litecoin', coinGeckoId: 'litecoin' },
  { symbol: 'BCH', yahooSymbol: 'BCH-USD', name: 'Bitcoin Cash', coinGeckoId: 'bitcoin-cash' },
  { symbol: 'ATOM', yahooSymbol: 'ATOM-USD', name: 'Cosmos', coinGeckoId: 'cosmos' },
  
  // Top 31-50
  { symbol: 'XLM', yahooSymbol: 'XLM-USD', name: 'Stellar', coinGeckoId: 'stellar' },
  { symbol: 'XMR', yahooSymbol: 'XMR-USD', name: 'Monero', coinGeckoId: 'monero' },
  { symbol: 'ETC', yahooSymbol: 'ETC-USD', name: 'Ethereum Classic', coinGeckoId: 'ethereum-classic' },
  { symbol: 'NEAR', yahooSymbol: 'NEAR-USD', name: 'NEAR Protocol', coinGeckoId: 'near' },
  { symbol: 'APT', yahooSymbol: 'APT21794-USD', name: 'Aptos', coinGeckoId: 'aptos' },
  { symbol: 'HBAR', yahooSymbol: 'HBAR-USD', name: 'Hedera', coinGeckoId: 'hedera-hashgraph' },
  { symbol: 'FIL', yahooSymbol: 'FIL-USD', name: 'Filecoin', coinGeckoId: 'filecoin' },
  { symbol: 'ARB', yahooSymbol: 'ARB11841-USD', name: 'Arbitrum', coinGeckoId: 'arbitrum' },
  { symbol: 'OP', yahooSymbol: 'OP-USD', name: 'Optimism', coinGeckoId: 'optimism' },
  { symbol: 'ALGO', yahooSymbol: 'ALGO-USD', name: 'Algorand', coinGeckoId: 'algorand' },
  
  // DeFi & Layer 2
  { symbol: 'AAVE', yahooSymbol: 'AAVE-USD', name: 'Aave', coinGeckoId: 'aave' },
  { symbol: 'MKR', yahooSymbol: 'MKR-USD', name: 'Maker', coinGeckoId: 'maker' },
  { symbol: 'CRV', yahooSymbol: 'CRV-USD', name: 'Curve DAO', coinGeckoId: 'curve-dao-token' },
  { symbol: 'SNX', yahooSymbol: 'SNX-USD', name: 'Synthetix', coinGeckoId: 'synthetix-network-token' },
  { symbol: 'COMP', yahooSymbol: 'COMP-USD', name: 'Compound', coinGeckoId: 'compound-governance-token' },
  
  // Meme & Community
  { symbol: 'PEPE', yahooSymbol: 'PEPE24478-USD', name: 'Pepe', coinGeckoId: 'pepe' },
  { symbol: 'WIF', yahooSymbol: 'WIF-USD', name: 'dogwifhat', coinGeckoId: 'dogwifcoin' },
  { symbol: 'FLOKI', yahooSymbol: 'FLOKI-USD', name: 'Floki', coinGeckoId: 'floki' },
  
  // Emerging & Other Popular
  { symbol: 'INJ', yahooSymbol: 'INJ-USD', name: 'Injective', coinGeckoId: 'injective-protocol' },
  { symbol: 'SUI', yahooSymbol: 'SUI20947-USD', name: 'Sui', coinGeckoId: 'sui' },
  { symbol: 'SEI', yahooSymbol: 'SEI-USD', name: 'Sei', coinGeckoId: 'sei-network' },
  { symbol: 'TIA', yahooSymbol: 'TIA22861-USD', name: 'Celestia', coinGeckoId: 'celestia' },
  { symbol: 'RENDER', yahooSymbol: 'RNDR-USD', name: 'Render', coinGeckoId: 'render-token' },
  { symbol: 'IMX', yahooSymbol: 'IMX10603-USD', name: 'Immutable X', coinGeckoId: 'immutable-x' },
  { symbol: 'FTM', yahooSymbol: 'FTM-USD', name: 'Fantom', coinGeckoId: 'fantom' },
  { symbol: 'VET', yahooSymbol: 'VET-USD', name: 'VeChain', coinGeckoId: 'vechain' },
  { symbol: 'GRT', yahooSymbol: 'GRT6719-USD', name: 'The Graph', coinGeckoId: 'the-graph' },
  { symbol: 'SAND', yahooSymbol: 'SAND-USD', name: 'The Sandbox', coinGeckoId: 'the-sandbox' },
  { symbol: 'MANA', yahooSymbol: 'MANA-USD', name: 'Decentraland', coinGeckoId: 'decentraland' },
  { symbol: 'AXS', yahooSymbol: 'AXS-USD', name: 'Axie Infinity', coinGeckoId: 'axie-infinity' },
];

export const METAL_SYMBOLS = [
  { symbol: 'XAU', yahooSymbol: 'GC=F', name: 'Gold', twelveDataSymbol: 'XAU/USD' },
  { symbol: 'XAG', yahooSymbol: 'SI=F', name: 'Silver', twelveDataSymbol: 'XAG/USD' },
  { symbol: 'XPT', yahooSymbol: 'PL=F', name: 'Platinum', twelveDataSymbol: 'XPT/USD' },
  { symbol: 'XPD', yahooSymbol: 'PA=F', name: 'Palladium', twelveDataSymbol: 'XPD/USD' },
  { symbol: 'XCU', yahooSymbol: 'HG=F', name: 'Copper', twelveDataSymbol: 'XCU/USD' },
];

// Popular stock symbols (can be extended)
export const STOCK_SYMBOLS = [
  { symbol: 'AAPL', yahooSymbol: 'AAPL', name: 'Apple Inc.' },
  { symbol: 'MSFT', yahooSymbol: 'MSFT', name: 'Microsoft Corporation' },
  { symbol: 'GOOGL', yahooSymbol: 'GOOGL', name: 'Alphabet Inc.' },
  { symbol: 'AMZN', yahooSymbol: 'AMZN', name: 'Amazon.com Inc.' },
  { symbol: 'TSLA', yahooSymbol: 'TSLA', name: 'Tesla Inc.' },
  { symbol: 'META', yahooSymbol: 'META', name: 'Meta Platforms Inc.' },
  { symbol: 'NVDA', yahooSymbol: 'NVDA', name: 'NVIDIA Corporation' },
  { symbol: 'JPM', yahooSymbol: 'JPM', name: 'JPMorgan Chase & Co.' },
  { symbol: 'V', yahooSymbol: 'V', name: 'Visa Inc.' },
  { symbol: 'WMT', yahooSymbol: 'WMT', name: 'Walmart Inc.' },
];

export const ALL_SYMBOLS = [...CRYPTO_SYMBOLS, ...METAL_SYMBOLS, ...STOCK_SYMBOLS];

export const SYMBOL_MAP = new Map(
  ALL_SYMBOLS.map((s) => [s.symbol, s.yahooSymbol])
);

export const REVERSE_SYMBOL_MAP = new Map(
  ALL_SYMBOLS.map((s) => [s.yahooSymbol, s.symbol])
);
