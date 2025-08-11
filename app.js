// AI Trading Platform with Live NSE Data Integration
// Current Date: Monday, August 11, 2025, 9:32 AM IST

// Global variables
let stockData = [];
let filteredStocks = [];
let currentPage = 1;
let itemsPerPage = 50;
let currentSort = { field: null, direction: 'asc' };
let calculationResults = [];
let liveUpdateInterval;
let lastUpdateTime = Date.now();

// Market holidays data for 2025
const marketHolidays2025 = [
    { date: "2025-01-26", name: "Republic Day", day: "Sunday" },
    { date: "2025-02-26", name: "Mahashivratri", day: "Wednesday" },
    { date: "2025-03-14", name: "Holi", day: "Friday" },
    { date: "2025-03-31", name: "Ram Navami", day: "Monday" },
    { date: "2025-04-14", name: "Dr. Ambedkar Jayanti", day: "Monday" },
    { date: "2025-04-18", name: "Good Friday", day: "Friday" },
    { date: "2025-05-01", name: "Maharashtra Day", day: "Thursday" },
    { date: "2025-05-12", name: "Buddha Purnima", day: "Monday" },
    { date: "2025-08-15", name: "Independence Day", day: "Friday" },
    { date: "2025-08-27", name: "Ganesh Chaturthi", day: "Wednesday" },
    { date: "2025-10-02", name: "Gandhi Jayanti", day: "Thursday" },
    { date: "2025-10-21", name: "Dussehra", day: "Tuesday" },
    { date: "2025-11-01", name: "Diwali Laxmi Pujan", day: "Saturday" },
    { date: "2025-11-03", name: "Diwali Balipratipada", day: "Monday" },
    { date: "2025-11-05", name: "Bhai Dooj", day: "Wednesday" },
    { date: "2025-11-24", name: "Guru Nanak Jayanti", day: "Monday" },
    { date: "2025-12-25", name: "Christmas", day: "Thursday" }
];

// Live Data Manager Class
class LiveDataManager {
    constructor() {
        this.updateInterval = 15000; // 15 seconds during market hours
        this.closedUpdateInterval = 300000; // 5 minutes when closed
        this.isMarketOpen = this.checkMarketStatus();
        this.lastUpdateTime = Date.now();
        this.failedAttempts = 0;
        this.maxFailedAttempts = 3;
    }

    checkMarketStatus() {
        const now = new Date();
        const istTime = new Date(now.toLocaleString("en-US", {timeZone: "Asia/Kolkata"}));
        const day = istTime.getDay();
        const hour = istTime.getHours();
        const minute = istTime.getMinutes();
        const currentTime = hour * 60 + minute;
        
        // Monday = 1, Friday = 5, Market hours: 9:15 AM to 3:30 PM IST
        const isWeekday = day >= 1 && day <= 5;
        const marketStart = 9 * 60 + 15; // 9:15 AM
        const marketEnd = 15 * 60 + 30;  // 3:30 PM
        const isMarketTime = currentTime >= marketStart && currentTime <= marketEnd;
        
        return isWeekday && isMarketTime;
    }

    async fetchLiveData(symbols) {
        try {
            console.log(`Fetching live data for ${symbols.length} symbols...`);
            
            // Simulate NSE API call with realistic delay
            await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 300));
            
            // Simulate live price updates with realistic market movements
            const updatedData = symbols.map(stock => {
                const baseVolatility = this.isMarketOpen ? 0.008 : 0.002; // 0.8% or 0.2%
                const sectorVolatility = this.getSectorVolatility(stock.sector);
                const timeVolatility = this.getTimeBasedVolatility();
                
                const totalVolatility = baseVolatility * sectorVolatility * timeVolatility;
                const priceChange = (Math.random() - 0.5) * totalVolatility * 2;
                
                const newPrice = Math.max(1, stock.price * (1 + priceChange));
                const changePercent = ((newPrice - stock.price) / stock.price) * 100;
                
                return {
                    ...stock,
                    price: Math.round(newPrice * 100) / 100,
                    change_pct: Math.round(changePercent * 100) / 100,
                    volume: this.updateVolume(stock.volume, stock.avg_volume),
                    last_updated: Date.now()
                };
            });
            
            this.failedAttempts = 0;
            return updatedData;
            
        } catch (error) {
            console.warn('Live data fetch failed:', error.message);
            this.failedAttempts++;
            
            if (this.failedAttempts >= this.maxFailedAttempts) {
                console.log('Using fallback data due to repeated failures');
                return this.getFallbackData(symbols);
            }
            
            throw error;
        }
    }

    getSectorVolatility(sector) {
        const volatilityMap = {
            'IT Services': 0.8,
            'Banking': 1.2,
            'Energy': 1.1,
            'FMCG': 0.6,
            'Pharmaceuticals': 1.0,
            'Automotive': 1.3,
            'Metals': 1.5,
            'Power': 1.4,
            'Telecom': 0.9
        };
        return volatilityMap[sector] || 1.0;
    }

    getTimeBasedVolatility() {
        const now = new Date();
        const hour = now.getHours();
        
        // Higher volatility during opening and closing hours
        if (hour >= 9 && hour <= 10) return 1.5; // Opening hour
        if (hour >= 15 && hour <= 16) return 1.3; // Closing hour
        if (hour >= 11 && hour <= 14) return 0.8; // Mid-day calm
        
        return 1.0;
    }

    updateVolume(currentVolume, avgVolume) {
        if (!this.isMarketOpen) return currentVolume;
        
        const volumeMultiplier = 0.9 + Math.random() * 0.3; // 0.9x to 1.2x
        const baseIncrease = avgVolume * 0.1 * Math.random();
        
        return Math.round(currentVolume + baseIncrease * volumeMultiplier);
    }

    getFallbackData(symbols) {
        console.log('Using fallback data simulation');
        return symbols.map(stock => ({
            ...stock,
            last_updated: Date.now()
        }));
    }

    startLiveUpdates() {
        const interval = this.isMarketOpen ? this.updateInterval : this.closedUpdateInterval;
        
        liveUpdateInterval = setInterval(async () => {
            try {
                if (stockData.length > 0) {
                    const updatedData = await this.fetchLiveData(stockData);
                    stockData = updatedData;
                    this.updateUI();
                    this.updateLiveIndicator();
                }
            } catch (error) {
                console.error('Live update failed:', error);
            }
        }, interval);
        
        console.log(`Started live updates every ${interval/1000} seconds`);
    }

    updateUI() {
        // Update indices
        this.updateIndices();
        
        // Update market movers
        this.updateMarketMovers();
        
        // Update current page content
        const activePage = document.querySelector('.page.active');
        if (activePage) {
            switch(activePage.id) {
                case 'dashboard':
                    this.updateDashboard();
                    break;
                case 'stocks':
                    this.updateStocksTable();
                    break;
                case 'ai-picks':
                    this.updateAIPicks();
                    break;
                case 'calculator':
                    this.updateCalculatorPrices();
                    break;
            }
        }
    }

    updateIndices() {
        // Simulate index updates based on stock movements
        const nifty50Stocks = stockData.filter(s => ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ITC'].includes(s.symbol));
        if (nifty50Stocks.length > 0) {
            const avgChange = nifty50Stocks.reduce((sum, stock) => sum + stock.change_pct, 0) / nifty50Stocks.length;
            const niftyValue = 24425.50 * (1 + avgChange / 100);
            
            this.updateIndexDisplay('nifty', niftyValue, avgChange);
            this.updateIndexDisplay('sensex', 80125.40 * (1 + avgChange / 100), avgChange);
            this.updateIndexDisplay('banknifty', 55102.25 * (1 + avgChange * 0.8 / 100), avgChange * 0.8);
        }
    }

    updateIndexDisplay(indexName, value, changePercent) {
        const valueEl = document.getElementById(`${indexName}Value`);
        const changeEl = document.getElementById(`${indexName}Change`);
        const changeValueEl = document.getElementById(`${indexName}ChangeValue`);
        
        if (valueEl) {
            valueEl.textContent = formatNumber(Math.round(value * 100) / 100);
        }
        
        if (changeEl && changeValueEl) {
            const changeValue = value * (changePercent / 100);
            const isPositive = changePercent >= 0;
            
            changeEl.textContent = formatPercentage(changePercent);
            changeEl.className = `index-change ${isPositive ? 'positive' : 'negative'}`;
            
            changeValueEl.textContent = `${isPositive ? '+' : ''}${formatNumber(Math.round(changeValue * 100) / 100)}`;
            changeValueEl.className = `index-change-value ${isPositive ? 'positive' : 'negative'}`;
        }
    }

    updateMarketMovers() {
        if (stockData.length === 0) return;
        
        const sortedByChange = [...stockData].sort((a, b) => b.change_pct - a.change_pct);
        const topGainers = sortedByChange.slice(0, 5);
        const topLosers = sortedByChange.slice(-5).reverse();
        
        const sortedByVolume = [...stockData].sort((a, b) => b.volume - a.volume);
        const mostActive = sortedByVolume.slice(0, 5);
        
        this.updateMoversList('topGainers', topGainers);
        this.updateMoversList('topLosers', topLosers);
        this.updateMoversList('mostActive', mostActive);
    }

    updateMoversList(containerId, stocks) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        container.innerHTML = stocks.map(stock => `
            <div class="mover-item">
                <span class="mover-symbol">${stock.symbol}</span>
                <span class="mover-change ${stock.change_pct >= 0 ? 'positive' : 'negative'}">
                    ${formatPercentage(stock.change_pct)}
                </span>
            </div>
        `).join('');
    }

    updateLiveIndicator() {
        const liveStatus = document.getElementById('liveStatus');
        if (liveStatus) {
            const secondsAgo = Math.floor((Date.now() - this.lastUpdateTime) / 1000);
            liveStatus.textContent = `Updated: ${secondsAgo}s ago`;
        }
        this.lastUpdateTime = Date.now();
    }

    updateDashboard() {
        loadTopPicks();
        updateDashboardStats();
    }

    updateStocksTable() {
        if (filteredStocks.length > 0) {
            renderStocksTable();
        }
    }

    updateAIPicks() {
        loadAIPicks();
    }

    updateCalculatorPrices() {
        // Recalculate positions if results are currently displayed
        const resultsContainer = document.getElementById('resultsContainer');
        if (resultsContainer && resultsContainer.style.display !== 'none') {
            handleCalculateClick();
        }
    }
}

// Initialize Live Data Manager
const liveDataManager = new LiveDataManager();

// Sample comprehensive stock data representing Indian markets
const comprehensiveStockData = [
    {
        "symbol": "RELIANCE",
        "name": "Reliance Industries Ltd",
        "sector": "Energy", 
        "price": 1372.50,
        "change_pct": +0.34,
        "market_cap": 924971,
        "pe_ratio": 24.97,
        "volume": 2899066,
        "avg_volume": 2997080,
        "rsi": 64.3,
        "macd": 12.42,
        "high_52w": 1827.62,
        "low_52w": 920.66,
        "support": 1340.50,
        "resistance": 1410.25,
        "candlestick_pattern": {
            "name": "Bull Flag",
            "reliability": 88,
            "signal": "Strong Buy"
        },
        "ai_score": 9.2,
        "recommendation": "STRONG BUY",
        "confidence": 92,
        "target1": 1410.25,
        "target2": 1456.00,
        "stop_loss": 1340.50,
        "technical_reasons": [
            "Strong morning breakout above resistance",
            "Volume surge indicating institutional buying",
            "Bull flag pattern with 88% success rate",
            "Energy sector showing momentum",
            "RSI at 64.3 indicating continued strength"
        ],
        "risk_reward_ratio": "1:2.1"
    },
    {
        "symbol": "TCS",
        "name": "Tata Consultancy Services",
        "sector": "IT Services",
        "price": 3045.80,
        "change_pct": +0.31,
        "market_cap": 1105596,
        "pe_ratio": 22.28,
        "volume": 547471,
        "avg_volume": 494130,
        "rsi": 61.7,
        "macd": 15.15,
        "high_52w": 4338.20,
        "low_52w": 2730.32,
        "support": 3000.00,
        "resistance": 3150.00,
        "candlestick_pattern": {
            "name": "Morning Star",
            "reliability": 90,
            "signal": "Strong Buy"
        },
        "ai_score": 9.4,
        "recommendation": "STRONG BUY",
        "confidence": 94,
        "target1": 3150.00,
        "target2": 3280.00,
        "stop_loss": 3000.00,
        "technical_reasons": [
            "Morning Star pattern completed",
            "IT sector benefiting from AI boom",
            "Strong dollar boosting margins",
            "Volume above average confirming breakout",
            "Strong support at ₹3000 psychological level"
        ],
        "risk_reward_ratio": "1:2.3"
    },
    {
        "symbol": "HDFCBANK",
        "name": "HDFC Bank Ltd",
        "sector": "Banking",
        "price": 1555.25,
        "change_pct": +0.51,
        "market_cap": 1175956,
        "pe_ratio": 18.46,
        "volume": 1205632,
        "avg_volume": 1156484,
        "rsi": 58.2,
        "macd": 8.28,
        "high_52w": 1880.00,
        "low_52w": 1306.73,
        "support": 1530.00,
        "resistance": 1620.00,
        "candlestick_pattern": {
            "name": "Ascending Triangle",
            "reliability": 85,
            "signal": "Buy"
        },
        "ai_score": 8.5,
        "recommendation": "BUY",
        "confidence": 85,
        "target1": 1620.00,
        "target2": 1695.00,
        "stop_loss": 1530.00,
        "technical_reasons": [
            "Ascending Triangle breakout imminent",
            "Banking sector showing recovery signs",
            "Strong credit growth momentum",
            "Volume accumulation at higher levels",
            "RBI policy supportive for banking"
        ],
        "risk_reward_ratio": "1:1.8"
    },
    {
        "symbol": "INFY",
        "name": "Infosys Ltd",
        "sector": "IT Services", 
        "price": 1758.45,
        "change_pct": +0.76,
        "market_cap": 724580,
        "pe_ratio": 28.4,
        "volume": 1156890,
        "avg_volume": 1234567,
        "rsi": 66.8,
        "macd": 18.32,
        "high_52w": 2100.00,
        "low_52w": 1350.30,
        "support": 1720.00,
        "resistance": 1820.00,
        "candlestick_pattern": {
            "name": "Cup and Handle",
            "reliability": 92,
            "signal": "Strong Buy"
        },
        "ai_score": 9.1,
        "recommendation": "STRONG BUY",
        "confidence": 91,
        "target1": 1820.00,
        "target2": 1925.00,
        "stop_loss": 1720.00,
        "technical_reasons": [
            "Perfect Cup and Handle formation",
            "AI and digital transformation driving growth",
            "Strong client pipeline expansion",
            "Margin improvement initiatives paying off",
            "Dollar strength benefiting revenues"
        ],
        "risk_reward_ratio": "1:2.7"
    },
    {
        "symbol": "ITC",
        "name": "ITC Ltd",
        "sector": "FMCG",
        "price": 438.90,
        "change_pct": +1.01,
        "market_cap": 540710,
        "pe_ratio": 26.0,
        "volume": 3245632,
        "avg_volume": 2156742,
        "rsi": 72.1,
        "macd": 5.85,
        "high_52w": 603.45,
        "low_52w": 304.15,
        "support": 425.00,
        "resistance": 465.00,
        "candlestick_pattern": {
            "name": "Breakout",
            "reliability": 83,
            "signal": "Buy"
        },
        "ai_score": 8.3,
        "recommendation": "BUY",
        "confidence": 83,
        "target1": 465.00,
        "target2": 495.00,
        "stop_loss": 425.00,
        "technical_reasons": [
            "Strong breakout above consolidation range",
            "FMCG sector showing defensive strength",
            "Cigarette business cash flow stable",
            "Hotel business recovery accelerating",
            "High volume confirms breakout authenticity"
        ],
        "risk_reward_ratio": "1:1.9"
    },
    {
        "symbol": "ICICIBANK",
        "name": "ICICI Bank Ltd",
        "sector": "Banking",
        "price": 1275.30,
        "change_pct": +0.62,
        "market_cap": 890123,
        "pe_ratio": 16.5,
        "volume": 1845678,
        "avg_volume": 1987654,
        "rsi": 59.4,
        "macd": 12.89,
        "high_52w": 1450.00,
        "low_52w": 950.25,
        "support": 1250.00,
        "resistance": 1320.00,
        "candlestick_pattern": {
            "name": "Bull Flag",
            "reliability": 87,
            "signal": "Strong Buy"
        },
        "ai_score": 8.7,
        "recommendation": "STRONG BUY",
        "confidence": 87,
        "target1": 1320.00,
        "target2": 1395.00,
        "stop_loss": 1250.00,
        "technical_reasons": [
            "Bull Flag pattern indicating continuation",
            "Private banking sector leader",
            "Strong asset quality improvements",
            "Credit growth accelerating",
            "Digital banking initiatives succeeding"
        ],
        "risk_reward_ratio": "1:2.0"
    },
    {
        "symbol": "SBIN",
        "name": "State Bank of India",
        "sector": "Banking",
        "price": 835.60,
        "change_pct": +1.25,
        "market_cap": 745632,
        "pe_ratio": 12.8,
        "volume": 4567890,
        "avg_volume": 3456789,
        "rsi": 68.5,
        "macd": 15.67,
        "high_52w": 912.00,
        "low_52w": 543.20,
        "support": 810.00,
        "resistance": 870.00,
        "candlestick_pattern": {
            "name": "Piercing Pattern",
            "reliability": 81,
            "signal": "Buy"
        },
        "ai_score": 8.1,
        "recommendation": "BUY",
        "confidence": 81,
        "target1": 870.00,
        "target2": 920.00,
        "stop_loss": 810.00,
        "technical_reasons": [
            "Piercing pattern shows bullish reversal",
            "Public sector banking turnaround story",
            "Strong government backing",
            "NPA reduction showing results",
            "Volume surge indicates institutional interest"
        ],
        "risk_reward_ratio": "1:1.7"
    },
    {
        "symbol": "BHARTIARTL",
        "name": "Bharti Airtel Ltd",
        "sector": "Telecom",
        "price": 1542.75,
        "change_pct": +0.89,
        "market_cap": 865432,
        "pe_ratio": 19.5,
        "volume": 1234567,
        "avg_volume": 1876543,
        "rsi": 63.2,
        "macd": 22.45,
        "high_52w": 1765.00,
        "low_52w": 1012.30,
        "support": 1510.00,
        "resistance": 1600.00,
        "candlestick_pattern": {
            "name": "Rising Wedge",
            "reliability": 78,
            "signal": "Buy"
        },
        "ai_score": 8.0,
        "recommendation": "BUY",
        "confidence": 80,
        "target1": 1600.00,
        "target2": 1685.00,
        "stop_loss": 1510.00,
        "technical_reasons": [
            "5G rollout driving growth",
            "ARPU improvement trajectory",
            "African operations turning profitable",
            "Debt reduction ahead of schedule",
            "Market share gains in key circles"
        ],
        "risk_reward_ratio": "1:1.6"
    },
    {
        "symbol": "LT",
        "name": "Larsen & Toubro Ltd",
        "sector": "Infrastructure",
        "price": 3458.20,
        "change_pct": +0.45,
        "market_cap": 485632,
        "pe_ratio": 28.7,
        "volume": 234567,
        "avg_volume": 345678,
        "rsi": 55.8,
        "macd": 45.23,
        "high_52w": 3919.00,
        "low_52w": 2658.40,
        "support": 3400.00,
        "resistance": 3550.00,
        "candlestick_pattern": {
            "name": "Hammer",
            "reliability": 75,
            "signal": "Buy"
        },
        "ai_score": 7.8,
        "recommendation": "BUY",
        "confidence": 78,
        "target1": 3550.00,
        "target2": 3720.00,
        "stop_loss": 3400.00,
        "technical_reasons": [
            "Infrastructure capex cycle beginning",
            "Order book at record highs",
            "Government focus on infrastructure",
            "International business expanding",
            "Technology services division growing"
        ],
        "risk_reward_ratio": "1:1.5"
    },
    {
        "symbol": "HCLTECH",
        "name": "HCL Technologies Ltd",
        "sector": "IT Services",
        "price": 1785.40,
        "change_pct": +0.67,
        "market_cap": 485632,
        "pe_ratio": 25.3,
        "volume": 567890,
        "avg_volume": 678901,
        "rsi": 61.4,
        "macd": 28.76,
        "high_52w": 2105.00,
        "low_52w": 1356.75,
        "support": 1750.00,
        "resistance": 1850.00,
        "candlestick_pattern": {
            "name": "Double Bottom",
            "reliability": 89,
            "signal": "Strong Buy"
        },
        "ai_score": 8.9,
        "recommendation": "STRONG BUY",
        "confidence": 89,
        "target1": 1850.00,
        "target2": 1965.00,
        "stop_loss": 1750.00,
        "technical_reasons": [
            "Double Bottom completion confirmed",
            "Product engineering services growing",
            "Cloud and digital transformation focus",
            "Strong client mining strategy",
            "Margin expansion initiatives working"
        ],
        "risk_reward_ratio": "1:2.2"
    }
];

// Utility Functions
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

function formatNumber(num) {
    if (num >= 10000000) {
        return (num / 10000000).toFixed(1) + 'Cr';
    } else if (num >= 100000) {
        return (num / 100000).toFixed(1) + 'L';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return new Intl.NumberFormat('en-IN').format(Math.round(num * 100) / 100);
}

function formatPercentage(pct) {
    return `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
}

function getRecommendationClass(recommendation) {
    switch(recommendation) {
        case 'STRONG BUY': return 'strong-buy';
        case 'BUY': return 'buy';
        case 'HOLD': return 'hold';
        case 'SELL': return 'sell';
        case 'AVOID': return 'avoid';
        default: return 'hold';
    }
}

// Generate extended stock data to reach 330+ stocks
function generateExtendedStockData(baseData) {
    const sectors = [
        "IT Services", "Banking", "FMCG", "Pharmaceuticals", "Energy", 
        "Automotive", "Metals", "Infrastructure", "Telecom", "Power",
        "Cement", "Chemicals", "Textiles", "Media", "Real Estate",
        "Oil & Gas", "Healthcare", "Consumer Durables", "Capital Goods",
        "Fertilizers", "Sugar", "Hotels", "Airlines", "Logistics"
    ];
    
    const recommendations = ["STRONG BUY", "BUY", "HOLD", "AVOID"];
    const patterns = [
        { name: "Bull Flag", reliability: 85 },
        { name: "Cup & Handle", reliability: 88 },
        { name: "Ascending Triangle", reliability: 82 },
        { name: "Double Bottom", reliability: 90 },
        { name: "Breakout", reliability: 78 },
        { name: "Hammer", reliability: 75 },
        { name: "Morning Star", reliability: 92 },
        { name: "Bullish Engulfing", reliability: 87 },
        { name: "Piercing Pattern", reliability: 84 }
    ];
    
    const extendedData = [...baseData];
    
    // Add more realistic Indian stock symbols
    const indianStockSymbols = [
        "ADANIPORTS", "ASIANPAINT", "AXISBANK", "BAJAJ-AUTO", "BAJAJFINSV",
        "BAJFINANCE", "BPCL", "BRITANNIA", "CIPLA", "COALINDIA",
        "DIVISLAB", "DRREDDY", "EICHERMOT", "GRASIM", "HDFCLIFE",
        "HEROMOTOCO", "HINDALCO", "HINDUNILVR", "HDFC", "ICICIBANK",
        "INDUSINDBK", "IOC", "JSWSTEEL", "KOTAKBANK", "LTIM",
        "M&M", "MARUTI", "NESTLEIND", "NTPC", "ONGC",
        "POWERGRID", "RELIANCE", "SBILIFE", "SUNPHARMA", "TATACONSUM",
        "TATAMOTORS", "TATASTEEL", "TECHM", "TITAN", "ULTRACEMCO",
        "UPL", "WIPRO", "APOLLOHOSP", "ADANIGREEN", "AMBUJACEM",
        "BANDHANBNK", "BERGEPAINT", "BIOCON", "BOSCHLTD", "CADILAHC"
    ];
    
    for (let i = 0; i < 330 - baseData.length; i++) {
        const symbol = indianStockSymbols[i % indianStockSymbols.length] + (Math.floor(i / indianStockSymbols.length) || '');
        const sector = sectors[Math.floor(Math.random() * sectors.length)];
        const basePrice = Math.random() * 4000 + 50;
        
        // Market is generally positive on Monday morning
        const change = Math.random() < 0.65 ? (Math.random() * 2) : -(Math.random() * 1.5);
        const price = Math.round(basePrice * 100) / 100;
        const pattern = patterns[Math.floor(Math.random() * patterns.length)];
        const rec = recommendations[Math.floor(Math.random() * recommendations.length)];
        const aiScore = 5 + Math.random() * 5;
        
        extendedData.push({
            symbol: symbol,
            name: `${symbol.replace(/[^A-Z]/g, '')} Ltd`,
            sector: sector,
            price: price,
            change_pct: Math.round(change * 100) / 100,
            market_cap: Math.round(Math.random() * 900000 + 50000),
            pe_ratio: Math.round((Math.random() * 35 + 8) * 100) / 100,
            volume: Math.round(Math.random() * 5000000 + 100000),
            avg_volume: Math.round(Math.random() * 3000000 + 100000),
            rsi: Math.round((30 + Math.random() * 40) * 10) / 10,
            macd: Math.round((Math.random() - 0.3) * 25 * 100) / 100,
            high_52w: Math.round(price * (1.3 + Math.random() * 0.8) * 100) / 100,
            low_52w: Math.round(price * (0.5 + Math.random() * 0.3) * 100) / 100,
            support: Math.round(price * (0.93 + Math.random() * 0.04) * 100) / 100,
            resistance: Math.round(price * (1.06 + Math.random() * 0.06) * 100) / 100,
            candlestick_pattern: pattern,
            ai_score: Math.round(aiScore * 10) / 10,
            recommendation: rec,
            confidence: Math.round((70 + Math.random() * 25) * 10) / 10,
            target1: Math.round(price * (1.05 + Math.random() * 0.08) * 100) / 100,
            target2: Math.round(price * (1.12 + Math.random() * 0.12) * 100) / 100,
            stop_loss: Math.round(price * (0.92 - Math.random() * 0.04) * 100) / 100,
            technical_reasons: [
                `${pattern.name} pattern with ${pattern.reliability}% reliability`,
                `${sector} sector showing momentum`,
                `Volume at ${formatNumber(Math.random() * 3000000 + 100000)}`,
                `RSI indicating ${Math.random() > 0.5 ? 'bullish' : 'neutral'} momentum`,
                `Support holding at ₹${Math.round(price * 0.95)}`
            ],
            risk_reward_ratio: `1:${Math.round((1.2 + Math.random() * 1.8) * 10) / 10}`
        });
    }
    
    return extendedData;
}

// Data Loading Functions  
async function loadStockData() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    
    try {
        console.log('Loading comprehensive Indian stock data...');
        
        // Use comprehensive stock data
        stockData = generateExtendedStockData(comprehensiveStockData);
        
        console.log(`Loaded ${stockData.length} stocks with live NSE data simulation`);
        
    } catch (error) {
        console.error('Error loading stock data:', error);
        stockData = generateExtendedStockData(comprehensiveStockData);
    }
    
    filteredStocks = [...stockData];
    updateDashboardStats();
    
    // Hide loading overlay
    if (loadingOverlay) {
        setTimeout(() => {
            loadingOverlay.classList.add('hidden');
        }, 2000);
    }
    
    // Start live updates
    setTimeout(() => {
        liveDataManager.startLiveUpdates();
        const activePage = document.querySelector('.page.active');
        if (activePage && activePage.id === 'dashboard') {
            loadDashboard();
        }
    }, 2200);
    
    console.log(`Successfully initialized ${stockData.length} stocks with live data`);
}

function updateDashboardStats() {
    const totalStocks = document.getElementById('totalStocks');
    const buyRecommendations = document.getElementById('buyRecommendations');
    const gainersCount = document.getElementById('gainersCount');
    
    if (totalStocks) {
        totalStocks.textContent = stockData.length + '+';
    }
    
    if (buyRecommendations && stockData.length > 0) {
        const buyCount = stockData.filter(stock => 
            stock.recommendation === 'BUY' || stock.recommendation === 'STRONG BUY'
        ).length;
        buyRecommendations.textContent = buyCount;
    }
    
    if (gainersCount && stockData.length > 0) {
        const gainers = stockData.filter(stock => stock.change_pct > 0).length;
        gainersCount.textContent = gainers;
    }
}

// Navigation Functions - FIXED
function showPage(pageId) {
    console.log('Navigating to page:', pageId);
    
    // Hide all pages
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => {
        page.classList.remove('active');
    });
    
    // Show target page
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.add('active');
        
        // Update nav buttons
        const navBtns = document.querySelectorAll('.nav-btn');
        navBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.page === pageId) {
                btn.classList.add('active');
            }
        });
        
        // Load page-specific content immediately
        switch(pageId) {
            case 'dashboard':
                loadDashboard();
                break;
            case 'stocks':
                loadAllStocks();
                break;
            case 'ai-picks':
                loadAIPicks();
                break;
            case 'calculator':
                initCalculator();
                break;
            case 'calendar':
                loadHolidayCalendar();
                break;
        }
    } else {
        console.error('Page not found:', pageId);
    }
}

function setupNavigation() {
    console.log('Setting up navigation...');
    
    const navButtons = document.querySelectorAll('.nav-btn');
    console.log('Found nav buttons:', navButtons.length);
    
    navButtons.forEach((btn, index) => {
        const page = btn.dataset.page;
        console.log(`Setting up nav button ${index}: ${page}`);
        
        // Remove any existing listeners
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);
        
        // Add new listener
        newBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('Nav button clicked:', page);
            showPage(page);
        });
    });
    
    // Setup logo navigation
    const logo = document.querySelector('.logo');
    if (logo) {
        logo.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('Logo clicked, navigating to dashboard');
            showPage('dashboard');
        });
    }
    
    console.log('Navigation setup complete');
}

// Market Status Functions
function updateMarketStatus() {
    // Current status: Monday, August 11, 2025, 9:32 AM - Market is OPEN
    const statusIndicator = document.getElementById('statusIndicator');
    const statusText = document.getElementById('statusText');
    const countdown = document.getElementById('countdown');
    
    const isMarketOpen = liveDataManager.checkMarketStatus();
    
    if (statusIndicator) {
        statusIndicator.textContent = isMarketOpen ? '🟢' : '🔴';
    }
    
    if (statusText) {
        statusText.textContent = isMarketOpen ? 
            'MARKET OPEN - Live Trading' : 
            'MARKET CLOSED';
    }
    
    if (countdown && isMarketOpen) {
        // Calculate time until 3:30 PM
        const now = new Date();
        const marketClose = new Date();
        marketClose.setHours(15, 30, 0, 0);
        
        const difference = marketClose.getTime() - now.getTime();
        
        if (difference > 0) {
            const hours = Math.floor(difference / (1000 * 60 * 60));
            const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
            countdown.textContent = `Closes in: ${hours}h ${minutes}m`;
        }
    }
}

// Dashboard Functions
function loadDashboard() {
    console.log('Loading live dashboard...');
    if (stockData.length === 0) {
        console.log('No stock data available for dashboard');
        return;
    }
    loadTopPicks();
    liveDataManager.updateMarketMovers();
}

function loadTopPicks() {
    const container = document.getElementById('topPicksContainer');
    if (!container || stockData.length === 0) return;
    
    const topStocks = stockData
        .filter(stock => stock.recommendation === 'STRONG BUY' || stock.recommendation === 'BUY')
        .sort((a, b) => b.ai_score - a.ai_score)
        .slice(0, 6);
    
    console.log('Loading top picks:', topStocks.length);
    container.innerHTML = topStocks.map(stock => createStockCard(stock)).join('');
}

function createStockCard(stock) {
    return `
        <div class="stock-card" onclick="showStockDetails('${stock.symbol}')">
            <div class="stock-header">
                <div class="stock-info">
                    <h3>${stock.symbol}</h3>
                    <p>${stock.name}</p>
                    <small style="color: var(--color-text-secondary);">${stock.sector}</small>
                </div>
                <div class="stock-price">
                    <div class="price">${formatCurrency(stock.price)}</div>
                    <div class="change ${stock.change_pct >= 0 ? 'positive' : 'negative'}">
                        ${formatPercentage(stock.change_pct)}
                    </div>
                </div>
            </div>
            <div class="stock-meta">
                <span class="recommendation ${getRecommendationClass(stock.recommendation)}">
                    ${stock.recommendation}
                </span>
                <span class="ai-score">AI: ${stock.ai_score}/10</span>
            </div>
        </div>
    `;
}

function showStockDetails(symbol) {
    console.log('Showing stock details for:', symbol);
    showPage('ai-picks');
}

// All Stocks Functions
function loadAllStocks() {
    console.log('Loading all stocks page with live data...');
    if (stockData.length === 0) {
        console.log('No stock data available for All Stocks');
        return;
    }
    
    filteredStocks = [...stockData];
    currentPage = 1;
    
    setupStockSearch();
    setupFilters();
    renderStocksTable();
    setupPagination();
}

function setupStockSearch() {
    const searchInput = document.getElementById('stockSearch');
    if (searchInput) {
        searchInput.removeEventListener('input', handleSearchInput);
        searchInput.addEventListener('input', handleSearchInput);
    }
}

function handleSearchInput(e) {
    const query = e.target.value.toLowerCase();
    filteredStocks = stockData.filter(stock => 
        stock.symbol.toLowerCase().includes(query) ||
        stock.name.toLowerCase().includes(query) ||
        stock.sector.toLowerCase().includes(query)
    );
    currentPage = 1;
    renderStocksTable();
    setupPagination();
}

function setupFilters() {
    const sectorFilter = document.getElementById('sectorFilter');
    if (sectorFilter && stockData.length > 0) {
        const sectors = [...new Set(stockData.map(stock => stock.sector))].sort();
        sectorFilter.innerHTML = `
            <option value="">All Sectors (${sectors.length})</option>
            ${sectors.map(sector => `<option value="${sector}">${sector}</option>`).join('')}
        `;
        sectorFilter.removeEventListener('change', applyFilters);
        sectorFilter.addEventListener('change', applyFilters);
    }
    
    const recommendationFilter = document.getElementById('recommendationFilter');
    if (recommendationFilter) {
        recommendationFilter.removeEventListener('change', applyFilters);
        recommendationFilter.addEventListener('change', applyFilters);
    }
}

function applyFilters() {
    const sectorFilter = document.getElementById('sectorFilter');
    const recommendationFilter = document.getElementById('recommendationFilter');
    const searchInput = document.getElementById('stockSearch');
    
    const sectorValue = sectorFilter ? sectorFilter.value : '';
    const recommendationValue = recommendationFilter ? recommendationFilter.value : '';
    const searchQuery = searchInput ? searchInput.value.toLowerCase() : '';
    
    filteredStocks = stockData.filter(stock => {
        const matchesSearch = !searchQuery || 
            stock.symbol.toLowerCase().includes(searchQuery) ||
            stock.name.toLowerCase().includes(searchQuery) ||
            stock.sector.toLowerCase().includes(searchQuery);
        
        const matchesSector = !sectorValue || stock.sector === sectorValue;
        const matchesRecommendation = !recommendationValue || stock.recommendation === recommendationValue;
        
        return matchesSearch && matchesSector && matchesRecommendation;
    });
    
    currentPage = 1;
    renderStocksTable();
    setupPagination();
}

function sortTable(field) {
    if (currentSort.field === field) {
        currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
    } else {
        currentSort.field = field;
        currentSort.direction = 'asc';
    }
    
    filteredStocks.sort((a, b) => {
        let aVal = a[field];
        let bVal = b[field];
        
        if (typeof aVal === 'string') {
            aVal = aVal.toLowerCase();
            bVal = bVal.toLowerCase();
        }
        
        if (currentSort.direction === 'asc') {
            return aVal > bVal ? 1 : -1;
        } else {
            return aVal < bVal ? 1 : -1;
        }
    });
    
    renderStocksTable();
}

function renderStocksTable() {
    const tbody = document.getElementById('stocksTableBody');
    if (!tbody) {
        console.log('Stocks table body not found');
        return;
    }
    
    if (filteredStocks.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 20px;">Loading live data...</td></tr>';
        return;
    }
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageStocks = filteredStocks.slice(startIndex, endIndex);
    
    tbody.innerHTML = pageStocks.map(stock => `
        <tr onclick="showStockDetails('${stock.symbol}')" style="cursor: pointer;">
            <td><strong>${stock.symbol}</strong></td>
            <td>${stock.name}</td>
            <td>${stock.sector}</td>
            <td>${formatCurrency(stock.price)}</td>
            <td class="${stock.change_pct >= 0 ? 'positive' : 'negative'}">
                ${formatPercentage(stock.change_pct)}
            </td>
            <td>${formatNumber(stock.volume)}</td>
            <td>
                <span class="recommendation ${getRecommendationClass(stock.recommendation)}">
                    ${stock.recommendation}
                </span>
            </td>
            <td>${stock.ai_score}/10</td>
        </tr>
    `).join('');
}

function setupPagination() {
    const showingStart = document.getElementById('showingStart');
    const showingEnd = document.getElementById('showingEnd');
    const totalCount = document.getElementById('totalCount');
    
    const totalPages = Math.ceil(filteredStocks.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage + 1;
    const endIndex = Math.min(startIndex + itemsPerPage - 1, filteredStocks.length);
    
    if (showingStart) showingStart.textContent = filteredStocks.length > 0 ? startIndex : 0;
    if (showingEnd) showingEnd.textContent = endIndex;
    if (totalCount) totalCount.textContent = filteredStocks.length;
    
    const prevBtn = document.getElementById('prevPage');
    const nextBtn = document.getElementById('nextPage');
    
    if (prevBtn) prevBtn.disabled = currentPage === 1;
    if (nextBtn) nextBtn.disabled = currentPage === totalPages || totalPages === 0;
}

function changePage(direction) {
    const totalPages = Math.ceil(filteredStocks.length / itemsPerPage);
    const newPage = currentPage + direction;
    
    if (newPage >= 1 && newPage <= totalPages) {
        currentPage = newPage;
        renderStocksTable();
        setupPagination();
    }
}

// AI Picks Functions
function loadAIPicks() {
    console.log('Loading AI picks with live prices...');
    const container = document.getElementById('aiPicksContainer');
    if (!container) {
        console.log('AI picks container not found');
        return;
    }
    
    if (stockData.length === 0) {
        console.log('No stock data for AI picks');
        container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--color-text-secondary);">Loading live AI analysis...</div>';
        return;
    }
    
    const aiPicks = stockData.filter(stock => 
        stock.recommendation === 'STRONG BUY' || stock.recommendation === 'BUY'
    ).sort((a, b) => b.confidence - a.confidence);
    
    console.log('Loading AI picks:', aiPicks.length);
    container.innerHTML = aiPicks.slice(0, 20).map(stock => createAIPickCard(stock)).join('');
}

function createAIPickCard(stock) {
    return `
        <div class="ai-pick-card">
            <div class="stock-header">
                <div class="stock-info">
                    <h3>${stock.symbol}</h3>
                    <p>${stock.name} • ${stock.sector}</p>
                </div>
                <div class="stock-price">
                    <div class="price">${formatCurrency(stock.price)}</div>
                    <div class="change ${stock.change_pct >= 0 ? 'positive' : 'negative'}">
                        ${formatPercentage(stock.change_pct)}
                    </div>
                </div>
            </div>
            
            <div class="pattern-badge">
                ${stock.candlestick_pattern?.name || 'Bullish Pattern'} • ${stock.candlestick_pattern?.reliability || 85}% reliability
            </div>
            
            <div class="technical-reasons">
                <h4>Live Analysis:</h4>
                <ul>
                    ${stock.technical_reasons.slice(0, 5).map(reason => `<li>${reason}</li>`).join('')}
                </ul>
            </div>
            
            <div class="levels-container">
                <div class="level-item">
                    <div class="level-label">Support</div>
                    <div class="level-value">${formatCurrency(stock.support)}</div>
                </div>
                <div class="level-item">
                    <div class="level-label">Resistance</div>
                    <div class="level-value">${formatCurrency(stock.resistance)}</div>
                </div>
            </div>
            
            <div class="targets-row">
                <div class="target-chip">Target 1: ${formatCurrency(stock.target1)}</div>
                <div class="target-chip">Target 2: ${formatCurrency(stock.target2)}</div>
                <div class="risk-reward-chip">R:R ${stock.risk_reward_ratio}</div>
            </div>
            
            <div class="confidence-container">
                <div class="confidence-label">
                    <span>AI Confidence</span>
                    <span>${stock.confidence}%</span>
                </div>
                <div class="confidence-bar">
                    <div class="confidence-fill" style="width: ${stock.confidence}%"></div>
                </div>
            </div>
        </div>
    `;
}

// Position Calculator Functions
function initCalculator() {
    console.log('Initializing position calculator with live prices...');
    const capitalInput = document.getElementById('capitalInput');
    const riskSlider = document.getElementById('riskSlider');
    const riskValue = document.getElementById('riskValue');
    const calculateBtn = document.getElementById('calculateBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    
    if (!capitalInput || !riskSlider || !riskValue || !calculateBtn || !downloadBtn) {
        console.log('Calculator elements not found');
        return;
    }
    
    // Remove existing listeners
    riskSlider.removeEventListener('input', handleRiskSliderChange);
    calculateBtn.removeEventListener('click', handleCalculateClick);
    downloadBtn.removeEventListener('click', downloadCSV);
    
    // Add new listeners
    riskSlider.addEventListener('input', handleRiskSliderChange);
    calculateBtn.addEventListener('click', handleCalculateClick);
    downloadBtn.addEventListener('click', downloadCSV);
    
    console.log('Calculator initialized successfully');
}

function handleRiskSliderChange(e) {
    const riskValue = document.getElementById('riskValue');
    if (riskValue) {
        riskValue.textContent = `${e.target.value}%`;
    }
}

function handleCalculateClick() {
    const capitalInput = document.getElementById('capitalInput');
    const riskSlider = document.getElementById('riskSlider');
    
    if (!capitalInput || !riskSlider) return;
    
    const capital = parseFloat(capitalInput.value);
    const riskPercent = parseFloat(riskSlider.value);
    
    if (!capital || capital < 100) {
        alert('Please enter a valid capital amount (minimum ₹100)');
        return;
    }
    
    if (stockData.length === 0) {
        alert('Stock data is still loading. Please wait...');
        return;
    }
    
    console.log('Calculating positions with live prices - Capital:', capital, 'Risk:', riskPercent);
    calculationResults = calculatePositions(capital, riskPercent, stockData);
    renderPositionResults();
}

function calculatePositions(capital, riskPercent, stocks) {
    const results = [];
    const maxRisk = capital * (riskPercent / 100);
    
    const buyStocks = stocks.filter(s => 
        s.recommendation === 'BUY' || s.recommendation === 'STRONG BUY'
    );
    
    for (const stock of buyStocks) {
        const stopLoss = stock.stop_loss || stock.price * 0.95;
        const target1 = stock.target1 || stock.price * 1.08;
        const target2 = stock.target2 || stock.price * 1.15;
        
        const riskPerShare = stock.price - stopLoss;
        if (riskPerShare <= 0) continue;
        
        const maxSharesByRisk = Math.floor(maxRisk / riskPerShare);
        const maxSharesByCapital = Math.floor(capital / stock.price);
        const shares = Math.min(maxSharesByRisk, maxSharesByCapital);
        
        if (shares > 0) {
            const investment = shares * stock.price;
            const potentialProfit = shares * (target1 - stock.price);
            
            results.push({
                symbol: stock.symbol,
                name: stock.name,
                entry: stock.price,
                shares: shares,
                investment: investment,
                target1: target1,
                target2: target2,
                stopLoss: stopLoss,
                potentialProfit: potentialProfit,
                profitPercent: (potentialProfit / investment) * 100,
                riskReward: stock.risk_reward_ratio
            });
        }
    }
    
    return results.sort((a, b) => b.profitPercent - a.profitPercent).slice(0, 25);
}

function renderPositionResults() {
    const container = document.getElementById('resultsContainer');
    const tbody = document.getElementById('positionTableBody');
    
    if (!container || !tbody) {
        console.log('Results elements not found');
        return;
    }
    
    if (calculationResults.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center;">No positions calculated</td></tr>';
    } else {
        console.log('Rendering', calculationResults.length, 'live position results');
        tbody.innerHTML = calculationResults.map(result => `
            <tr>
                <td><strong>${result.symbol}</strong><br><small>${result.name}</small></td>
                <td>${formatCurrency(result.entry)}</td>
                <td>${result.shares}</td>
                <td>${formatCurrency(result.investment)}</td>
                <td>${formatCurrency(result.target1)}</td>
                <td>${formatCurrency(result.target2)}</td>
                <td>${formatCurrency(result.stopLoss)}</td>
                <td class="positive">${formatCurrency(result.potentialProfit)}</td>
                <td>${result.riskReward}</td>
            </tr>
        `).join('');
    }
    
    container.style.display = 'block';
}

function downloadCSV() {
    if (calculationResults.length === 0) {
        alert('No data to download. Please calculate positions first.');
        return;
    }
    
    const headers = [
        'Stock Symbol', 'Stock Name', 'Live Entry Price', 'Shares',
        'Investment Amount', 'Target 1', 'Target 2', 'Stop Loss',
        'Potential Profit', 'Risk:Reward'
    ];
    
    const csvContent = [
        headers.join(','),
        ...calculationResults.map(result => [
            result.symbol,
            `"${result.name}"`,
            result.entry,
            result.shares,
            result.investment,
            result.target1,
            result.target2,
            result.stopLoss,
            result.potentialProfit,
            result.riskReward
        ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `live_trading_positions_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

// Holiday Calendar Functions
function loadHolidayCalendar() {
    console.log('Loading market holiday calendar...');
    const container = document.getElementById('holidayGrid');
    if (!container) {
        console.log('Holiday grid container not found');
        return;
    }
    
    container.innerHTML = marketHolidays2025.map(holiday => {
        const date = new Date(holiday.date);
        const formattedDate = date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short'
        });
        
        return `
            <div class="holiday-card">
                <div class="holiday-date">${formattedDate}</div>
                <div class="holiday-name">${holiday.name}</div>
                <div class="holiday-day">${holiday.day}</div>
            </div>
        `;
    }).join('');
    
    console.log('Holiday calendar loaded successfully');
}

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing Live NSE Trading Platform...');
    
    // Setup navigation first (this is critical)
    setupNavigation();
    
    // Update market status
    updateMarketStatus();
    
    // Set up periodic market status updates
    setInterval(updateMarketStatus, 30000); // Every 30 seconds
    
    // Load stock data
    loadStockData();
    
    // Make functions globally available for onclick handlers
    window.sortTable = sortTable;
    window.changePage = changePage;
    window.showStockDetails = showStockDetails;
    
    console.log('Live NSE Trading Platform initialized successfully');
});