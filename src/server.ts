import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import logger from './utils/logger';
import prisma from './db';
import jobScheduler from './jobs/scheduler';

// Import routes
import pricesRouter from './routes/prices';
import newsRouter from './routes/news';
import agentRouter from './routes/agent';
import portfolioRouter from './routes/portfolio';
import watchlistRouter from './routes/watchlist';

// Import services for WebSocket
import priceService from './services/priceService';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*', // Allow all origins for testing (including file:// protocol)
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true,
});

const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: '*', // Allow all origins for testing
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later',
});
app.use('/api/', limiter);

// Logging middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Routes
app.use('/api/prices', pricesRouter);
app.use('/api/news', newsRouter);
app.use('/api/agent', agentRouter);
app.use('/api/portfolio', portfolioRouter);
app.use('/api/watchlist', watchlistRouter);

// Root endpoint
app.get('/', (_req: Request, res: Response) => {
  res.json({
    message: 'Trading Bot Backend API',
    version: '1.0.0',
    endpoints: {
      prices: '/api/prices',
      news: '/api/news',
      agent: '/api/agent',
      portfolio: '/api/portfolio',
      watchlist: '/api/watchlist',
      health: '/health',
    },
  });
});

// Error handling middleware
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  logger.error('Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

// WebSocket connection handling
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);

  // Client explicitly subscribes to specific symbols for periodic updates
  socket.on('subscribe', (symbols: string[]) => {
    if (!Array.isArray(symbols) || symbols.length === 0) {
      logger.warn(`Client ${socket.id} sent invalid subscription request`);
      socket.emit('error', { message: 'Invalid symbols array' });
      return;
    }
    
    logger.info(`Client ${socket.id} subscribed to: ${symbols.join(', ')}`);
    socket.data.subscribedSymbols = symbols;
    socket.data.isSubscribed = true;
  });

  // Client requests a single price update for a specific symbol
  socket.on('getPrice', async (symbol: string) => {
    if (!symbol || typeof symbol !== 'string') {
      socket.emit('priceError', { symbol, message: 'Invalid symbol' });
      return;
    }

    try {
      logger.info(`Client ${socket.id} requested price for: ${symbol}`);
      const price = await priceService.getCurrentPrice(symbol.toUpperCase());
      
      if (price) {
        socket.emit('priceData', price);
      } else {
        socket.emit('priceError', { symbol, message: 'Price not available' });
      }
    } catch (error: any) {
      logger.error(`Error fetching price for ${symbol}:`, error);
      socket.emit('priceError', { symbol, message: error.message || 'Failed to fetch price' });
    }
  });

  // Client unsubscribes from periodic updates
  socket.on('unsubscribe', () => {
    logger.info(`Client ${socket.id} unsubscribed from updates`);
    socket.data.subscribedSymbols = [];
    socket.data.isSubscribed = false;
  });

  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

// Broadcast price updates via WebSocket - only to explicitly subscribed clients
const broadcastPriceUpdates = async () => {
  const sockets = await io.fetchSockets();
  
  for (const socket of sockets) {
    // Only send updates if client is explicitly subscribed
    if (!socket.data.isSubscribed) {
      continue;
    }

    const symbols = socket.data.subscribedSymbols || [];
    
    if (symbols.length > 0) {
      try {
        // Fetch only the requested symbols
        const prices = await Promise.all(
          symbols.map((symbol: string) => priceService.getCurrentPrice(symbol))
        );
        
        const validPrices = prices.filter(p => p !== null);
        
        if (validPrices.length > 0) {
          socket.emit('priceUpdate', validPrices);
        }
      } catch (error) {
        logger.error(`Error broadcasting prices to ${socket.id}:`, error);
        socket.emit('error', { message: 'Failed to fetch price updates' });
      }
    }
  }
};

// Start price broadcast every 30 seconds (reduced frequency)
setInterval(broadcastPriceUpdates, 30000);

// Start server
const startServer = async () => {
  try {
    // Initialize background jobs
    jobScheduler.init();

    httpServer.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`);
      logger.info(`📊 API available at http://localhost:${PORT}`);
      logger.info(`🔌 WebSocket available at ws://localhost:${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  await prisma.$disconnect();
  httpServer.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully...');
  await prisma.$disconnect();
  httpServer.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

startServer();
