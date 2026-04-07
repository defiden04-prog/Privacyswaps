import { NextResponse } from 'next/server';

const COINGECKO_API = 'https://api.coingecko.com/api/v3/simple/price';

// In-memory cache for prices
interface CacheEntry {
  data: Record<string, any>;
  timestamp: number;
}

const priceCache: Map<string, CacheEntry> = new Map();
const CACHE_DURATION = 30 * 1000; // 30 seconds

// Request deduplication
const pendingRequests: Map<string, Promise<Response>> = new Map();

// Only fetch essential cryptocurrencies to avoid rate limits
const CORE_CRYPTO_IDS = {
  'SOL': 'solana',
  'USDC': 'usd-coin',
  'USDT': 'tether',
  'BTC': 'bitcoin',
  'ETH': 'ethereum',
  'BNB': 'binancecoin',
  'MATIC': 'matic-network',
  'LINK': 'chainlink',
};

// Extended list for secondary fetch
const EXTENDED_CRYPTO_IDS = {
  'ADA': 'cardano',
  'XRP': 'ripple',
  'DOT': 'polkadot',
  'DOGE': 'dogecoin',
  'AVAX': 'avalanche-2',
  'UNI': 'uniswap',
  'ALGO': 'algorand',
  'VET': 'vechain',
  'ICP': 'internet-computer',
  'FIL': 'filecoin',
  'TRX': 'tron',
  'ETC': 'ethereum-classic',
  'XLM': 'stellar',
  'THETA': 'theta-token',
  'FTT': 'ftx-token',
  'HBAR': 'hedera-hashgraph',
  'NEAR': 'near',
  'FLOW': 'flow',
  'MANA': 'decentraland',
  'SAND': 'the-sandbox',
  'AXS': 'axie-infinity',
  'CHZ': 'chiliz',
  'ENJ': 'enjincoin',
  'BAT': 'basic-attention-token',
  'GRT': 'the-graph',
  'LRC': 'loopring',
  'STORJ': 'storj',
  'ANT': 'aragon',
  'REP': 'augur',
  'MKR': 'maker',
  'ZRX': '0x',
  'OMG': 'omisego',
  'LPT': 'livepeer',
  'RLC': 'iexec-rlc',
  'NMR': 'numeraire'
};

// Fallback prices in case API fails
const FALLBACK_PRICES: Record<string, number> = {
  'SOL': 150,
  'USDC': 1.0,
  'USDT': 1.0,
  'BTC': 60000,
  'ETH': 3000,
  'BNB': 400,
  'ADA': 0.5,
  'XRP': 0.6,
  'DOT': 8,
  'DOGE': 0.1,
  'AVAX': 35,
  'MATIC': 1.2,
  'LINK': 18,
  'UNI': 8,
  'ALGO': 0.2,
  'VET': 0.03,
  'ICP': 12,
  'FIL': 6,
  'TRX': 0.08,
  'ETC': 25,
  'XLM': 0.12,
  'THETA': 2,
  'FTT': 2,
  'HBAR': 0.08,
  'NEAR': 3,
  'FLOW': 1,
  'MANA': 0.6,
  'SAND': 0.8,
  'AXS': 8,
  'CHZ': 0.15,
  'ENJ': 0.4,
  'GRT': 0.2,
  'LRC': 0.3,
  'STORJ': 0.5,
  'ANT': 2,
  'REP': 1,
  'MKR': 2000,
  'ZRX': 0.3,
  'OMG': 1,
  'LPT': 8,
  'RLC': 2,
  'NMR': 20
};

async function fetchPricesFromCoinGecko(cryptoIds: Record<string, string>, attempt = 1): Promise<Record<string, number>> {
  try {
    const ids = Object.values(cryptoIds).join(',');
    const url = `${COINGECKO_API}?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000); // 8 second timeout

    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'PrivacySwap/1.0'
      },
      signal: controller.signal,
      next: { revalidate: 0 }
    });

    clearTimeout(timeout);

    // Handle rate limiting with exponential backoff
    if (response.status === 429) {
      const retryAfter = response.headers.get('retry-after');
      const waitTime = retryAfter ? parseInt(retryAfter) * 1000 : Math.pow(2, attempt) * 1000;
      
      if (attempt < 2) {
        // Only retry once for rate limits
        await new Promise(resolve => setTimeout(resolve, Math.min(waitTime, 5000)));
        return fetchPricesFromCoinGecko(cryptoIds, attempt + 1);
      }
      
      throw new Error(`Rate limited by CoinGecko (429) - attempt ${attempt}`);
    }

    if (!response.ok) {
      throw new Error(`CoinGecko API error: ${response.status}`);
    }

    const data = await response.json();
    const prices: Record<string, number> = {};

    // Map CoinGecko response back to our symbol format
    for (const [symbol, coinGeckoId] of Object.entries(cryptoIds)) {
      const coinData = data[coinGeckoId];
      if (coinData && coinData.usd !== undefined) {
        prices[symbol] = coinData.usd;
      }
    }

    return prices;
  } catch (error) {
    console.error(`Error fetching prices (attempt ${attempt}):`, error);
    throw error;
  }
}

export async function GET() {
  try {
    // Check cache first
    const cacheKey = 'coingecko-prices';
    const cachedEntry = priceCache.get(cacheKey);
    
    if (cachedEntry && Date.now() - cachedEntry.timestamp < CACHE_DURATION) {
      return NextResponse.json(cachedEntry.data, {
        headers: {
          'Cache-Control': 'public, max-age=30, s-maxage=30',
          'X-Cache': 'HIT'
        }
      });
    }

    // Check if there's already a pending request
    if (pendingRequests.has(cacheKey)) {
      return pendingRequests.get(cacheKey)!;
    }

    // Create a new request promise
    const requestPromise = (async () => {
      try {
        // Fetch core cryptocurrencies first (these are the most important)
        const corePrices = await fetchPricesFromCoinGecko(CORE_CRYPTO_IDS);

        // Try to fetch extended list but don't fail if rate limited
        let extendedPrices: Record<string, number> = {};
        try {
          // Add small delay to avoid hammering the API
          await new Promise(resolve => setTimeout(resolve, 100));
          extendedPrices = await fetchPricesFromCoinGecko(EXTENDED_CRYPTO_IDS);
        } catch (extendedError) {
          console.warn('Failed to fetch extended prices, using fallbacks:', extendedError);
          // Use fallback prices for extended list
          for (const symbol of Object.keys(EXTENDED_CRYPTO_IDS)) {
            if (symbol in FALLBACK_PRICES) {
              extendedPrices[symbol] = FALLBACK_PRICES[symbol];
            }
          }
        }

        // Combine all prices
        const allPrices = { ...corePrices, ...extendedPrices };

        // Ensure we have prices for all core tokens
        for (const [symbol, fallback] of Object.entries(FALLBACK_PRICES)) {
          if (!allPrices[symbol]) {
            allPrices[symbol] = fallback;
          }
        }

        const responseData = {
          success: true,
          prices: allPrices,
          timestamp: Date.now(),
          source: 'coingecko',
          cached: false,
          count: Object.keys(allPrices).length
        };

        // Cache the response
        priceCache.set(cacheKey, {
          data: responseData,
          timestamp: Date.now()
        });

        const response = NextResponse.json(responseData, {
          headers: {
            'Cache-Control': 'public, max-age=30, s-maxage=30',
            'X-Cache': 'MISS'
          }
        });

        return response;
      } catch (error) {
        console.error('Real-time price fetch error:', error);

        // Return fallback prices
        const fallbackResponse = {
          success: true,
          prices: FALLBACK_PRICES,
          timestamp: Date.now(),
          source: 'fallback',
          cached: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          count: Object.keys(FALLBACK_PRICES).length
        };

        // Cache fallback response for shorter duration
        priceCache.set(cacheKey, {
          data: fallbackResponse,
          timestamp: Date.now()
        });

        return NextResponse.json(fallbackResponse, {
          headers: {
            'Cache-Control': 'public, max-age=10, s-maxage=10',
            'X-Cache': 'FALLBACK'
          },
          status: 200
        });
      } finally {
        // Remove pending request
        pendingRequests.delete(cacheKey);
      }
    })();

    // Store the pending request
    pendingRequests.set(cacheKey, requestPromise);

    return requestPromise;
  } catch (error) {
    console.error('Unexpected error in prices API:', error);
    
    return NextResponse.json({
      success: true,
      prices: FALLBACK_PRICES,
      timestamp: Date.now(),
      source: 'fallback',
      error: 'API error',
      count: Object.keys(FALLBACK_PRICES).length
    }, {
      headers: {
        'Cache-Control': 'public, max-age=10, s-maxage=10'
      }
    });
  }
}
