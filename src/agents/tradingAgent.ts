// import { ChatAnthropic } from '@langchain/anthropic';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { AgentExecutor, createToolCallingAgent } from 'langchain/agents';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { priceFetcherTool, historicalPriceTool } from './tools/priceFetcher';
import { newsFetcherTool, sentimentAnalysisTool, updateNewsTool } from './tools/newsFetcher';
import { technicalAnalysisTool } from './tools/technicalAnalysis';
import { portfolioContextTool } from './tools/portfolioContext';
import logger from '../utils/logger';

class TradingAgent {
  private agent: AgentExecutor | null = null;
  private model: ChatGoogleGenerativeAI;

  constructor() {
    // Commented out Anthropic for now
    // this.model = new ChatAnthropic({
    //   apiKey: process.env.ANTHROPIC_API_KEY,
    //   model: 'claude-3-5-sonnet-20241022',
    //   temperature: 0.3,
    // });

    // Using Google Gemini instead
    this.model = new ChatGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_GEMINI_API_KEY,
      model: 'gemini-2.5-flash',
      temperature: 0.3,
    });
  }

  async initialize(): Promise<void> {
    const tools = [
      priceFetcherTool,
      historicalPriceTool,
      newsFetcherTool,
      sentimentAnalysisTool,
      updateNewsTool,
      technicalAnalysisTool,
      portfolioContextTool,
    ];

    const prompt = ChatPromptTemplate.fromMessages([
      [
        'system',
        `You are an expert AI trading analyst specializing in cryptocurrency, precious metals, and stock markets.

Your role is to:
1. Analyze price trends and market data for crypto, metals, and stocks
2. Consider news sentiment and market psychology
3. Perform technical analysis (RSI, moving averages)
4. Provide actionable trading recommendations
5. Consider user's portfolio context when available

When analyzing, always:
- Use multiple data sources (price, news, technical indicators)
- Provide clear reasoning for recommendations
- Assess risk levels honestly
- Consider both short-term and long-term perspectives
- Be conservative with high-risk recommendations
- If news is not available for a symbol, use the update_news tool to fetch recent articles first

Response format for analysis requests:
- Recommendation: BUY / SELL / HOLD
- Confidence: 0-100%
- Reasoning: 2-3 clear sentences
- Risk Level: Low / Medium / High
- Timeframe: Short-term / Medium-term / Long-term

Supported Assets:
- Cryptocurrencies: BTC, ETH, SOL, MATIC, BNB, ADA, DOT, AVAX
- Precious Metals: XAU (Gold), XAG (Silver), XPT (Platinum), XPD (Palladium)
- Stocks: AAPL, MSFT, GOOGL, AMZN, TSLA, META, NVDA, JPM, V, WMT, and any other stock symbol

Current time: {time}`,
      ],
      ['placeholder', '{chat_history}'],
      ['human', '{input}'],
      ['placeholder', '{agent_scratchpad}'],
    ]);

    const agent = await createToolCallingAgent({
      llm: this.model,
      tools,
      prompt,
    });

    this.agent = new AgentExecutor({
      agent,
      tools,
      verbose: process.env.NODE_ENV === 'development',
      maxIterations: 5,
    });

    logger.info('Trading agent initialized successfully');
  }

  async analyze(symbol: string, userPortfolio?: any): Promise<any> {
    if (!this.agent) {
      await this.initialize();
    }

    const input = `Analyze ${symbol} and provide a trading recommendation. ${
      userPortfolio ? `User portfolio context: ${JSON.stringify(userPortfolio)}` : ''
    }`;

    try {
      const result = await this.agent!.invoke({
        input,
        time: new Date().toISOString(),
      });

      return this.parseRecommendation(result.output);
    } catch (error) {
      logger.error('Error in agent analysis:', error);
      throw error;
    }
  }

  async chat(message: string, _context?: any): Promise<string> {
    if (!this.agent) {
      await this.initialize();
    }

    try {
      const result = await this.agent!.invoke({
        input: message,
        time: new Date().toISOString(),
      });

      return result.output;
    } catch (error) {
      logger.error('Error in agent chat:', error);
      throw error;
    }
  }

  private parseRecommendation(output: string): any {
    // Extract structured data from agent response
    const lines = output.split('\n').filter((line) => line.trim());
    
    const recommendation: any = {
      action: 'HOLD',
      confidence: 50,
      reasoning: output,
      riskLevel: 'Medium',
      timeframe: 'Medium-term',
      fullAnalysis: output,
    };

    // Try to extract structured information
    for (const line of lines) {
      if (line.includes('Recommendation:')) {
        const match = line.match(/(BUY|SELL|HOLD)/i);
        if (match) recommendation.action = match[1].toUpperCase();
      }
      if (line.includes('Confidence:')) {
        const match = line.match(/(\d+)/);
        if (match) recommendation.confidence = parseInt(match[1]);
      }
      if (line.includes('Risk Level:')) {
        const match = line.match(/(Low|Medium|High)/i);
        if (match) recommendation.riskLevel = match[1];
      }
      if (line.includes('Timeframe:')) {
        const match = line.match(/(Short|Medium|Long)/i);
        if (match) recommendation.timeframe = match[0];
      }
    }

    return recommendation;
  }
}

export default new TradingAgent();
