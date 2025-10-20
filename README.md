# Trading Bot Backend - MVP

A Node.js + TypeScript backend for a trading bot that tracks cryptocurrency and precious metals prices, aggregates news with sentiment analysis, and provides AI-powered trading recommendations using LangChain and Google Gemini.

## 🚀 Features

- **Real-time Price Tracking**: Track **50+ cryptocurrencies** and **5 precious metals**
  - **Cryptos**: BTC, ETH, SOL, USDT, BNB, XRP, DOGE, ADA, DOT, LINK, UNI, PEPE, and 38 more!
  - **Metals**: Gold (XAU), Silver (XAG), Platinum (XPT), Palladium (XPD), Copper (XCU)
- **Multi-Source Price Data**: 
  - CoinGecko & Binance for crypto
  - Twelve Data API for metals (professional-grade data)
  - Yahoo Finance as fallback
- **News Aggregation**: Fetch and store news articles with automated sentiment analysis
- **AI Trading Agent**: LangChain-powered agent with Google Gemini for trading recommendations
- **WebSocket Support**: Real-time price updates via Socket.IO
- **Portfolio Management**: Track holdings and calculate profit/loss
- **Watchlist**: Monitor favorite symbols
- **Background Jobs**: Automated price and news updates

## 📋 Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- API Keys:
  - Google Gemini (AI Studio) - Required for AI trading recommendations
  - NewsAPI.org - Required for news aggregation
  - Hugging Face - Required for sentiment analysis
  - **Twelve Data** - Required for metals pricing (800 calls/day free tier)

## 🛠️ Installation

### 1. Clone and Install Dependencies

```bash
cd be
npm install
```

### 2. Set Up Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```env
PORT=3001
NODE_ENV=development

# Database
DATABASE_URL="postgresql://username:password@localhost:5432/trading_bot?schema=public"

# API Keys
# ANTHROPIC_API_KEY=your_anthropic_api_key_here  # Commented out for now
GOOGLE_GEMINI_API_KEY=your_google_gemini_api_key_here  # Using Gemini instead
NEWSAPI_KEY=your_newsapi_key_here
HUGGINGFACE_API_KEY=your_huggingface_api_key_here
TWELVE_DATA_API_KEY=your_twelve_data_api_key_here  # For metals pricing

# CORS
CORS_ORIGIN=http://localhost:3000
```

**How to get API Keys:**

1. **Google Gemini**: Visit [Google AI Studio](https://makersuite.google.com/app/apikey) - Free
2. **NewsAPI**: Visit [NewsAPI.org](https://newsapi.org/) - Free tier: 100 requests/day
3. **Hugging Face**: Visit [Hugging Face](https://huggingface.co/settings/tokens) - Free
4. **Twelve Data**: Visit [Twelve Data](https://twelvedata.com/) - Free tier: 800 calls/day

### 3. Set Up Database

```bash
# Generate Prisma Client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# (Optional) Open Prisma Studio to view data
npm run prisma:studio
```

### 4. Start Development Server

```bash
npm run dev
```

Server will run at: `http://localhost:3001`

## 📡 API Endpoints

### Prices

- `GET /api/prices/:symbol` - Get current price for a symbol
- `GET /api/prices/:symbol/history?period=1d|7d|30d` - Historical prices
- `GET /api/prices/category/crypto` - All cryptocurrency prices
- `GET /api/prices/category/metals` - All metals prices

**Example:**
```bash
curl http://localhost:3001/api/prices/BTC
```

### News

- `GET /api/news/:symbol` - News for specific asset
- `GET /api/news/category/crypto` - All crypto news
- `GET /api/news/category/metals` - All metals news
- `GET /api/news/sentiment/:id` - Update sentiment for article

**Example:**
```bash
curl http://localhost:3001/api/news/BTC?limit=5
```

### AI Agent

- `POST /api/agent/analyze` - Get AI trading recommendation
- `POST /api/agent/chat` - Chat with AI agent
- `GET /api/agent/recommendations` - Get recent recommendations

**Example:**
```bash
curl -X POST http://localhost:3001/api/agent/analyze \
  -H "Content-Type: application/json" \
  -d '{"symbol": "BTC"}'
```

### Portfolio

- `POST /api/portfolio/add` - Add holding
- `GET /api/portfolio` - Get all holdings with current values
- `DELETE /api/portfolio/:symbol` - Remove holding

**Example:**
```bash
curl -X POST http://localhost:3001/api/portfolio/add \
  -H "Content-Type: application/json" \
  -d '{"symbol": "BTC", "quantity": 0.5, "avgPrice": 45000}'
```

### Watchlist

- `POST /api/watchlist/add` - Add symbol to watchlist
- `GET /api/watchlist` - Get all watched symbols
- `DELETE /api/watchlist/:symbol` - Remove from watchlist

**Example:**
```bash
curl -X POST http://localhost:3001/api/watchlist/add \
  -H "Content-Type: application/json" \
  -d '{"symbol": "ETH"}'
```

### Health Check

- `GET /health` - Server health status

## � Supported Symbols

### Cryptocurrencies (50)
**Top Market Cap:** BTC, ETH, USDT, BNB, SOL, USDC, XRP, DOGE, TRX, TON, ADA, AVAX, SHIB, DOT, LINK, MATIC, UNI, LTC, BCH, ATOM

**Emerging & DeFi:** XLM, XMR, ETC, NEAR, APT, HBAR, FIL, ARB, OP, ALGO, AAVE, MKR, CRV, SNX, COMP

**Meme & Others:** PEPE, WIF, FLOKI, INJ, SUI, SEI, TIA, RENDER, IMX, FTM, VET, GRT, SAND, MANA, AXS

### Metals (5)
- **XAU** - Gold
- **XAG** - Silver
- **XPT** - Platinum
- **XPD** - Palladium
- **XCU** - Copper

📖 **See [EXPANDED_CRYPTO_METALS.md](./EXPANDED_CRYPTO_METALS.md) for complete details on API sources and configuration.**

## 🔌 WebSocket (Socket.IO)

Connect to `ws://localhost:3001` for real-time price updates.

### New WebSocket Features (Updated)

The WebSocket system now supports:
1. **On-Demand Price Fetching** - Request single prices as needed
2. **Explicit Subscription** - Only receive updates when subscribed
3. **Multiple Fallback APIs** - Automatic backup if primary API fails

**Client Example - On-Demand:**
```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:3001');

// Request single price on-demand
socket.emit('getPrice', 'BTC');

socket.on('priceData', (price) => {
  console.log('Received price:', price);
});

socket.on('priceError', (error) => {
  console.error('Error:', error);
});
```

**Client Example - Subscription:**
```javascript
// Subscribe to periodic updates (every 5 seconds)
socket.emit('subscribe', ['BTC', 'ETH', 'SOL']);

// Listen for price updates
socket.on('priceUpdate', (prices) => {
  console.log('Price update:', prices);
});

// Unsubscribe when done
socket.emit('unsubscribe');
```

**WebSocket Events:**
- `subscribe` - Subscribe to periodic updates for specific symbols
- `unsubscribe` - Stop receiving periodic updates
- `getPrice` - Request a single price on-demand
- `priceUpdate` - Periodic price updates (every 5s for subscribed clients)
- `priceData` - Single price response
- `priceError` - Error response

📖 **See [PRICE_FETCHING_CHANGES.md](./PRICE_FETCHING_CHANGES.md) for complete details on the enhanced price fetching system.**

## 🤖 AI Agent Capabilities

The LangChain-powered agent can:
- Fetch current and historical prices
- Analyze news sentiment
- Perform technical analysis (RSI, SMA)
- Access user portfolio context
- Provide BUY/SELL/HOLD recommendations with confidence scores

**Agent Tools:**
- `price_fetcher` - Get current prices
- `historical_price_fetcher` - Analyze price trends
- `news_fetcher` - Get recent news
- `sentiment_analyzer` - Analyze sentiment
- `technical_analysis` - Calculate RSI and moving averages
- `portfolio_context` - Get user holdings

## ⚙️ Background Jobs

Automated jobs run on schedule:
- **Price Updates**: Every 30 seconds (crypto), 60 seconds (metals)
- **News Fetching**: Every 5 minutes
- **Sentiment Analysis**: Every 2 minutes

## 🗂️ Project Structure

```
/src
  /agents
    /tools              # LangChain tools
      priceFetcher.ts
      newsFetcher.ts
      technicalAnalysis.ts
      portfolioContext.ts
    tradingAgent.ts     # Main agent logic
  /services
    priceService.ts     # Yahoo Finance + CoinGecko
    newsService.ts      # NewsAPI integration
    sentimentService.ts # Hugging Face sentiment
    agentService.ts     # Agent orchestration
  /routes
    prices.ts
    news.ts
    agent.ts
    portfolio.ts
    watchlist.ts
  /jobs
    scheduler.ts        # Cron jobs
  /utils
    logger.ts
    cache.ts
    constants.ts
  db.ts                 # Prisma client
  server.ts             # Express + Socket.IO
```

## 📊 Supported Symbols

**Cryptocurrencies:**
- BTC (Bitcoin)
- ETH (Ethereum)
- SOL (Solana)
- MATIC (Polygon)
- BNB (Binance Coin)
- ADA (Cardano)
- DOT (Polkadot)
- AVAX (Avalanche)

**Metals:**
- XAU (Gold)
- XAG (Silver)
- XPT (Platinum)
- XPD (Palladium)

## 🔧 Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm start            # Start production server
npm run prisma:generate  # Generate Prisma client
npm run prisma:migrate   # Run database migrations
npm run prisma:studio    # Open Prisma Studio
```

## 🐛 Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Check `DATABASE_URL` in `.env`
- Run migrations: `npm run prisma:migrate`

### API Rate Limits
- Yahoo Finance: Use CoinGecko fallback (automatic)
- NewsAPI: Free tier has limits (100 requests/day)
- Hugging Face: May have rate limits on free tier

### Agent Not Working
- Verify `GOOGLE_GEMINI_API_KEY` is set correctly
- Check Google AI Studio API quota
- Review logs in `logs/` directory

## 📝 Notes

- No authentication implemented (educational project)
- Default userId: `default_user` for portfolio/watchlist
- Prices cached for 30 seconds
- Sentiment cached for 24 hours
- All timestamps in UTC

## 🎯 Next Steps

To use this backend:
1. Test endpoints using Postman or curl
2. Build a frontend (Next.js/React) to consume the API
3. Connect via WebSocket for real-time updates
4. Customize AI agent prompts in `agents/tradingAgent.ts`

## 📜 License

MIT

## 🤝 Support

For issues or questions, check the logs in `logs/` directory or review error responses from the API.
