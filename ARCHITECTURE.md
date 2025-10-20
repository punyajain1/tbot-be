# System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          TRADING BOT BACKEND                                 │
│                         (Node.js + TypeScript)                               │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                          CLIENT CONNECTIONS                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  REST API (HTTP)                          WebSocket (Socket.IO)              │
│  ┌────────────┐                          ┌────────────┐                     │
│  │  Postman   │                          │  Frontend  │                     │
│  │   curl     │◄────────────────────────►│   Client   │                     │
│  │  Frontend  │                          │            │                     │
│  └────────────┘                          └────────────┘                     │
│         │                                       │                            │
└─────────┼───────────────────────────────────────┼────────────────────────────┘
          │                                       │
          ▼                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        EXPRESS.JS SERVER (Port 3001)                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐            │
│  │  Rate Limiter   │  │   CORS Config   │  │  Error Handler  │            │
│  │  (100/15min)    │  │  (middleware)   │  │  (middleware)   │            │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘            │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           API ROUTES (Express Router)                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  /api/prices/*     /api/news/*     /api/agent/*   /api/portfolio/*          │
│  /api/watchlist/*  /health                                                   │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              SERVICE LAYER                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐         │
│  │  priceService    │  │  newsService     │  │ sentimentService │         │
│  │  - Yahoo Finance │  │  - NewsAPI       │  │ - Hugging Face   │         │
│  │  - CoinGecko     │  │  - Categorize    │  │ - FinBERT        │         │
│  │  - Cache (30s)   │  │  - Deduplicate   │  │ - Cache (24h)    │         │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘         │
│                                                                               │
│  ┌──────────────────────────────────────────────────────────────┐          │
│  │                    agentService                               │          │
│  │  ┌────────────────────────────────────────────────────────┐  │          │
│  │  │         LangChain Trading Agent (Claude 3.5)           │  │          │
│  │  ├────────────────────────────────────────────────────────┤  │          │
│  │  │  Tools:                                                 │  │          │
│  │  │  • price_fetcher         - Get current prices          │  │          │
│  │  │  • historical_fetcher    - Analyze trends              │  │          │
│  │  │  • news_fetcher          - Get news articles           │  │          │
│  │  │  • sentiment_analyzer    - Analyze sentiment           │  │          │
│  │  │  • technical_analysis    - RSI, SMA calculations       │  │          │
│  │  │  • portfolio_context     - User holdings               │  │          │
│  │  └────────────────────────────────────────────────────────┘  │          │
│  └──────────────────────────────────────────────────────────────┘          │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           BACKGROUND JOBS (node-cron)                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐            │
│  │ Price Updater   │  │  News Fetcher   │  │ Sentiment       │            │
│  │ Every 30s       │  │  Every 5min     │  │ Processor       │            │
│  │ (Crypto/Metals) │  │  (All sources)  │  │ Every 2min      │            │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘            │
│                                                                               │
│  ┌─────────────────┐                                                         │
│  │ WebSocket       │                                                         │
│  │ Broadcaster     │                                                         │
│  │ Every 5s        │                                                         │
│  └─────────────────┘                                                         │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            DATA LAYER (Prisma ORM)                           │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌──────────────────────────────────────────────────────────────┐           │
│  │                    PostgreSQL Database                        │           │
│  ├──────────────────────────────────────────────────────────────┤           │
│  │                                                               │           │
│  │  Tables:                                                      │           │
│  │  • prices              - Historical price data (indexed)     │           │
│  │  • news_articles       - News with sentiment (indexed)       │           │
│  │  • user_portfolio      - User holdings                       │           │
│  │  • watchlist           - Watched symbols                     │           │
│  │  • agent_recommendations - AI recommendation history         │           │
│  │                                                               │           │
│  └──────────────────────────────────────────────────────────────┘           │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          EXTERNAL APIs                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐       │
│  │Yahoo Finance│  │  CoinGecko  │  │  NewsAPI    │  │ Hugging Face│       │
│  │   (Price)   │  │  (Fallback) │  │   (News)    │  │ (Sentiment) │       │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘       │
│                                                                               │
│  ┌─────────────────────┐                                                     │
│  │ Google Gemini API  │                                                     │
│  │ (AI Recommendations)│                                                     │
│  └─────────────────────┘                                                     │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                          SUPPORTING SYSTEMS                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐         │
│  │  Winston Logger  │  │  Cache Service   │  │  Constants       │         │
│  │  - Error logs    │  │  - In-memory Map │  │  - Symbol maps   │         │
│  │  - Info logs     │  │  - TTL-based     │  │  - Configs       │         │
│  │  - Debug logs    │  │  - Auto cleanup  │  │                  │         │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘         │
│                                                                               │
└─────────────────────────────────────────────────────────────────────────────┘


DATA FLOW EXAMPLES:

1. GET PRICE REQUEST:
   Client → Express → priceService → Cache Check → Yahoo Finance API
   → Save to DB → Return to Client

2. AI ANALYSIS REQUEST:
   Client → Express → agentService → LangChain Agent
   → Tool Calls (price + news + sentiment + technical + portfolio)
   → Claude API → Parse Response → Save Recommendation → Return to Client

3. BACKGROUND PRICE UPDATE:
   Cron Job → priceService → Yahoo Finance API
   → Save to DB → WebSocket Broadcast → Connected Clients

4. NEWS WITH SENTIMENT:
   Cron Job (5min) → newsService → NewsAPI → Extract Symbols → Save to DB
   → Cron Job (2min) → sentimentService → Hugging Face API → Update DB

CACHING STRATEGY:
┌────────────────────────────────────────────┐
│ Cache Type       │ Duration  │ Purpose     │
├────────────────────────────────────────────┤
│ Price Data       │ 30 sec    │ Rate limit  │
│ Sentiment        │ 24 hours  │ API savings │
│ Cache Cleanup    │ 5 min     │ Memory mgmt │
└────────────────────────────────────────────┘

ERROR HANDLING:
┌────────────────────────────────────────────────────┐
│ Service          │ Error Strategy                  │
├────────────────────────────────────────────────────┤
│ Yahoo Finance    │ → Fallback to CoinGecko        │
│ CoinGecko        │ → Return cached data           │
│ NewsAPI          │ → Log error, return empty      │
│ Hugging Face     │ → Log error, skip sentiment    │
│ Claude API       │ → Log error, return 500        │
└────────────────────────────────────────────────────┘
```

## Key Architecture Patterns

### 1. **Layered Architecture**
```
Routes → Services → Database
          ↓
       External APIs
```

### 2. **Service Pattern**
Each service is responsible for one domain:
- `priceService` - Price data
- `newsService` - News aggregation
- `sentimentService` - Sentiment analysis
- `agentService` - AI orchestration

### 3. **Tool Pattern (LangChain)**
AI agent uses specialized tools:
- Each tool is a DynamicStructuredTool
- Tools are composable and reusable
- Agent decides which tools to use

### 4. **Background Job Pattern**
Cron-based scheduled tasks:
- Price updates (push to DB)
- News fetching (pull from API)
- Sentiment processing (batch operation)

### 5. **Caching Strategy**
Two-level caching:
- In-memory cache (fast, TTL-based)
- Database cache (persistent, historical)

### 6. **Error Handling**
Multiple fallback layers:
- Primary API fails → Fallback API
- All APIs fail → Cached data
- No cache → Log error, return null

### 7. **Real-time Updates**
WebSocket pub/sub pattern:
- Clients subscribe to symbols
- Server broadcasts updates
- Non-blocking async operations
