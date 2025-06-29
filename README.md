# MT5 Advanced Multi-Indicator Scanner

A sophisticated trading scanner that combines multiple technical analysis methods with real-time market data integration from multiple providers.

## Features

### 🎯 Dual Analysis Boards
- **EMA Cross + HTF Bias + RSI Filter**: Traditional crossover strategy with higher timeframe confirmation
- **Multiple EMA Stack Analysis**: Advanced trend detection using 5-EMA stack alignment

### 📊 Multi-Provider Market Data Integration
- **Twelve Data**: Premium provider with 800 requests/minute, comprehensive coverage
- **Alpha Vantage**: Reliable provider with forex and metals support
- **Demo Mode**: Unlimited simulated data for testing and development
- **Smart Provider Switching**: Easy toggle between data sources
- **Automatic Fallback**: Seamless fallback to demo data when API limits are reached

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
- **Data Source Selection**: Choose between Twelve Data, Alpha Vantage, or Demo Mode
- Customizable EMA periods (Fast/Slow + 5-EMA stack)
- RSI parameters and thresholds
- Risk management settings
- Confluence threshold adjustment

### 🚨 Intelligent Alerts
- High-confluence signal detection
- Real-time notifications with data source attribution
- Signal quality classification (High/Medium/Low)

## Setup Instructions

### 1. Get API Keys (Choose One or Both)

#### Option A: Twelve Data (Recommended)
1. Visit [Twelve Data](https://twelvedata.com/pricing)
2. Sign up for a free account (800 requests/minute)
3. Get your API key from the dashboard

#### Option B: Alpha Vantage
1. Visit [Alpha Vantage](https://www.alphavantage.co/support/#api-key)
2. Sign up for a free API key (5 requests/minute)
3. Copy your API key

### 2. Configure Environment
1. Copy `.env.example` to `.env`
2. Add your API keys:
   ```
   VITE_TWELVE_DATA_API_KEY=your_twelve_data_key_here
   VITE_ALPHA_VANTAGE_API_KEY=your_alpha_vantage_key_here
   ```

### 3. Run the Application
```bash
npm install
npm run dev
```

## Data Provider Comparison

### 🥇 Twelve Data (Recommended)
- **Rate Limit**: 800 requests per minute
- **Coverage**: Comprehensive (Forex, Stocks, Crypto, Commodities, Indices)
- **Data Quality**: High-quality real-time data
- **Best For**: Production use, high-frequency scanning

### 🥈 Alpha Vantage
- **Rate Limit**: 5 requests per minute (free tier)
- **Coverage**: Forex and metals primarily
- **Data Quality**: Reliable but limited
- **Best For**: Light usage, forex-focused strategies

### 🥉 Demo Mode
- **Rate Limit**: Unlimited
- **Coverage**: All instruments (simulated)
- **Data Quality**: Realistic simulated data
- **Best For**: Testing, development, strategy backtesting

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

## Data Source Switching

The application includes a built-in data source switcher that allows you to:

1. **Switch Between Providers**: Toggle between Twelve Data, Alpha Vantage, and Demo Mode
2. **Monitor Connection Status**: Real-time status indicators for each provider
3. **Automatic Fallback**: Seamless fallback to demo data if APIs fail
4. **Provider-Specific Alerts**: Alerts include data source attribution

## Production Deployment

For production use:
1. **Twelve Data**: Recommended for best performance and coverage
2. **Alpha Vantage Premium**: Consider upgrading for higher rate limits
3. **Redundancy**: Use both providers for maximum reliability
4. **Monitoring**: Implement proper error handling and monitoring
5. **Alerts**: Set up automated alerts (email, SMS, webhooks)

## API Rate Limits & Costs

### Twelve Data
- **Free Tier**: 800 requests/minute, 8 requests/second
- **Paid Plans**: Higher limits and additional features
- **Coverage**: 5000+ symbols across all asset classes

### Alpha Vantage
- **Free Tier**: 5 requests/minute, 500/day
- **Premium**: 75 requests/minute, 1200/day
- **Coverage**: Primarily forex and basic stocks

### Demo Mode
- **Unlimited**: No rate limits
- **Realistic**: Market-like price movements
- **Testing**: Perfect for strategy development

## Alternative Data Providers

The architecture supports easy integration with additional providers:
- **Polygon.io**: Professional-grade market data
- **IEX Cloud**: Reliable financial data API
- **Finnhub**: Real-time stock market data
- **Oanda API**: Direct forex broker integration

## License

This project is for educational and personal use. Please ensure compliance with your broker's terms of service and local regulations when using for live trading.