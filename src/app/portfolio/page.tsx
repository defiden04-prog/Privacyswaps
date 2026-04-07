"use client";

import { useState, useEffect } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Wallet, TrendingUp, TrendingDown, RefreshCw } from "lucide-react";

interface TokenBalance {
  symbol: string;
  name: string;
  balance: number;
  value: number;
  price: number;
  change24h: number;
  icon: string;
}

export default function PortfolioPage() {
  const { connected, publicKey } = useWallet();
  const [balances, setBalances] = useState<TokenBalance[]>([]);
  const [totalValue, setTotalValue] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchBalances = async () => {
      setIsLoading(true);
      
      const mockBalances: TokenBalance[] = [
        { symbol: "SOL", name: "Solana", balance: 12.5, value: 0, price: 0, change24h: 2.34, icon: "/solana.svg" },
        { symbol: "USDC", name: "USD Coin", balance: 500, value: 500, price: 1, change24h: 0.01, icon: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png" },
        { symbol: "BONK", name: "Bonk", balance: 15000000, value: 0, price: 0, change24h: -5.67, icon: "https://arweave.net/hQiPZOsRZXGXBJd_82PhVdlM_hACsT_q6wqwf5cSY7I" },
      ];

      try {
        const priceRes = await fetch("/api/prices");
        const priceData = await priceRes.json();
        
        if (priceData.success) {
          mockBalances.forEach(token => {
            if (priceData.prices[token.symbol]) {
              token.price = priceData.prices[token.symbol];
              token.value = token.balance * token.price;
            }
          });
        }
      } catch {
        mockBalances[0].price = 127;
        mockBalances[0].value = mockBalances[0].balance * 127;
      }

      setBalances(mockBalances);
      setTotalValue(mockBalances.reduce((sum, t) => sum + t.value, 0));
      setIsLoading(false);
    };

    fetchBalances();
    const interval = setInterval(fetchBalances, 30000);
    return () => clearInterval(interval);
  }, [connected, publicKey]);

    return (
      <div className="relative min-h-screen">
        <motion.div 
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        >
          <Image
            src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/images/images_1.png"
            alt=""
            fill
            className="object-cover"
          />
        </motion.div>
      
      <header className="fixed top-0 left-0 right-0 z-50 px-4 py-4 md:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-white/80 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back</span>
          </Link>
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/render/image/public/document-uploads/ChatGPT-Image-Nov-13-2025-09_11_42-PM-1765809488147.png?width=8000&height=8000&resize=contain"
              alt="Privacy Swap Logo"
              width={32}
              height={32}
              className="rounded-lg"
            />
            <span className="font-semibold text-white text-lg">Privacy Swap</span>
          </Link>
          <div className="w-20" />
        </div>
      </header>

      <main className="relative z-10 pt-24 px-4 md:px-10 pb-20 max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30">
              <Wallet className="w-6 h-6 text-purple-400" />
            </div>
            <h1 className="text-3xl font-bold text-white">Portfolio</h1>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="p-6 rounded-3xl bg-gradient-to-br from-purple-600/30 to-pink-600/30 border border-purple-500/30 backdrop-blur-xl mb-8"
          >
            <p className="text-white/60 text-sm mb-2">Total Balance</p>
            <div className="flex items-end gap-4">
              <span className="text-4xl font-bold text-white">
                ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              {isLoading && <RefreshCw className="w-5 h-5 text-white/40 animate-spin" />}
            </div>
            {connected && publicKey && (
              <p className="text-white/40 text-xs mt-3 font-mono">
                {publicKey.toBase58().slice(0, 8)}...{publicKey.toBase58().slice(-8)}
              </p>
            )}
          </motion.div>

          {!connected ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="p-12 rounded-3xl bg-white/5 border border-white/10 text-center"
            >
              <Wallet className="w-16 h-16 text-white/20 mx-auto mb-4" />
              <p className="text-white/60 text-lg mb-2">Connect your wallet</p>
              <p className="text-white/40 text-sm">View your portfolio by connecting a Solana wallet</p>
            </motion.div>
          ) : (
            <div className="space-y-3">
              <h2 className="text-white/80 font-medium mb-4">Your Assets</h2>
              {balances.map((token, i) => (
                <motion.div
                  key={token.symbol}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + i * 0.05 }}
                  className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img src={token.icon} alt={token.symbol} className="w-10 h-10 rounded-full" />
                      <div>
                        <p className="text-white font-medium">{token.symbol}</p>
                        <p className="text-white/40 text-sm">{token.name}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-white font-medium">
                        {token.balance.toLocaleString(undefined, { maximumFractionDigits: 4 })} {token.symbol}
                      </p>
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-white/60 text-sm">
                          ${token.value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                        <span className={`text-xs flex items-center gap-0.5 ${token.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {token.change24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          {Math.abs(token.change24h)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
