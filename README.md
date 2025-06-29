# MT5 Advanced Multi-Indicator Scanner

A sophisticated trading scanner that combines multiple technical analysis methods with real-time market data integration.

## Features

### 🎯 Dual Analysis Boards
- **EMA Cross + HTF Bias + RSI Filter**: Traditional crossover strategy with higher timeframe confirmation
- **Multiple EMA Stack Analysis**: Advanced trend detection using 5-EMA stack alignment

### 📊 Real-Time Market Data
- **Alpha Vantage Integration**: Live forex and metals data
- **Automatic Fallback**: Demo mode when API limits are reached
- **Smart Caching**: Optimized API usage with intelligent caching

### 🔍 Multi-Timeframe Analysis
- Scans 6 timeframes: M5, M15, M30, H1, H4, H8
- Confluence scoring across all timeframes
- Higher timeframe bias confirmation

### 📈 Comprehensive Instrument Coverage
- **Forex**: 50+ major, minor, and exotic pairs
- **Metals**: Gold, Silver, Platinum, Palladium
- **Commodities**: Oil, Natural Gas, Copper
- **Indices**: Major global stock indices
- **Crypto**: Bitcoin, Ethereum, and major altcoins

### 🎛️ Advanced Settings
- Customizable EMA periods (Fast/Slow + 5-EMA stack)
- RSI parameters and thresholds
- Risk management settings
- Confluence threshold adjustment

### 🚨 Intelligent Alerts
- High-confluence signal detection
- Real-time notifications
- Signal quality classification (High/Medium/Low)

## Setup Instructions

### 1. Get Alpha Vantage API Key
1. Visit [Alpha Vantage](https://www.alphavantage.co/support/#api-key)
2. Sign up for a free API key
3. Copy your API key

### 2. Configure Environment
1. Copy `.env.example` to `.env`
2. Replace `demo` with your actual API key:
   ```
   VITE_ALPHA_VANTAGE_API_KEY=your_actual_api_key_here
   ```

### 3. Run the Application
```bash
npm install
npm run dev
```

## API Rate Limits

### Alpha Vantage Free Tier
- **5 requests per minute**
- **500 requests per day**
- The application automatically handles rate limiting with:
  - 12-second delays between requests
  - Intelligent caching (1-minute cache)
  - Batch processing for multiple symbols

### Demo Mode
When using the demo API key or when rate limits are exceeded, the application automatically switches to demo mode with simulated market data.

## Technical Analysis Methods

### EMA Cross Board
- **Fast EMA** (default: 50) vs **Slow EMA** (default: 200)
- **Higher Timeframe Bias**: Confirms direction using higher timeframe EMAs
- **RSI Filter**: Filters signals based on RSI overbought/oversold levels

### EMA Stack Board
- **5-EMA Stack**: Uses EMAs 8, 21, 55, 89, 144
- **Stack Quality**: Measures alignment strength (Strong/Moderate/Weak)
- **Momentum Analysis**: Tracks stack momentum (Increasing/Stable/Decreasing)

### Confluence Scoring
- Combines signals from both analysis boards
- Scores each timeframe (0-100%)
- Generates high-quality signals only when confluence threshold is met

## Signal Quality Classification

- **High Quality**: 80%+ confluence, strong board alignment, RSI confirmation
- **Medium Quality**: 60-80% confluence, moderate alignment
- **Low Quality**: Below 60% confluence

## Risk Management

- **Position Sizing**: Automatic lot size calculation based on risk percentage
- **Stop Loss**: ATR-based or swing-based stop loss calculation
- **Take Profit**: Multiple TP levels (1R, 2R, 3R)
- **Risk/Reward**: Configurable risk-reward ratios

## Production Deployment

For production use:
1. Upgrade to Alpha Vantage premium plan for higher rate limits
2. Consider additional data providers for redundancy
3. Implement proper error handling and monitoring
4. Set up automated alerts (email, SMS, webhooks)

## Alternative Data Providers

The architecture supports easy integration with other providers:
- **Twelve Data**: Similar to Alpha Vantage with different rate limits
- **Polygon.io**: Professional-grade market data
- **IEX Cloud**: Reliable financial data API
- **Oanda API**: Direct forex broker integration

## License

This project is for educational and personal use. Please ensure compliance with your broker's terms of service and local regulations when using for live trading.