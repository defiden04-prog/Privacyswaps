"use client";

import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Users, Copy, Check, Gift, TrendingUp } from "lucide-react";

export default function ReferralPage() {
  const { connected, publicKey } = useWallet();
  const [copied, setCopied] = useState(false);

  const referralCode = publicKey ? publicKey.toBase58().slice(0, 8).toUpperCase() : "CONNECT";
  const referralLink = typeof window !== "undefined" 
    ? `${window.location.origin}?ref=${referralCode}` 
    : `https://privacyswap.io?ref=${referralCode}`;

  const stats = {
    totalReferrals: 12,
    pendingRewards: 45.5,
    claimedRewards: 120.3,
    tier: "Silver"
  };

  const tiers = [
    { name: "Bronze", referrals: "0-5", reward: "0.5%", color: "from-amber-700 to-amber-500" },
    { name: "Silver", referrals: "6-20", reward: "0.75%", color: "from-gray-400 to-gray-200" },
    { name: "Gold", referrals: "21-50", reward: "1%", color: "from-yellow-500 to-yellow-300" },
    { name: "Diamond", referrals: "50+", reward: "1.2%", color: "from-cyan-400 to-blue-400" },
  ];

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      console.error("Failed to copy");
    }
  };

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
            <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30">
              <Users className="w-6 h-6 text-emerald-400" />
            </div>
            <h1 className="text-3xl font-bold text-white">Referral Program</h1>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="p-6 rounded-3xl bg-gradient-to-br from-emerald-600/30 to-teal-600/30 border border-emerald-500/30 backdrop-blur-xl mb-6"
          >
            <p className="text-white/60 text-sm mb-3">Your Referral Link</p>
            <div className="flex items-center gap-3">
              <div className="flex-1 p-3 rounded-xl bg-black/30 border border-white/10 font-mono text-sm text-white/80 truncate">
                {connected ? referralLink : "Connect wallet to get your link"}
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => copyToClipboard(referralLink)}
                disabled={!connected}
                className="p-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
              </motion.button>
            </div>
            {connected && (
              <p className="text-white/40 text-xs mt-3">
                Share this link to earn rewards when friends swap
              </p>
            )}
          </motion.div>

          {connected && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
              {[
                { label: "Total Referrals", value: stats.totalReferrals, icon: Users },
                { label: "Current Tier", value: stats.tier, icon: TrendingUp },
                { label: "Pending Rewards", value: `$${stats.pendingRewards}`, icon: Gift },
                { label: "Total Claimed", value: `$${stats.claimedRewards}`, icon: Check },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.05 }}
                  className="p-4 rounded-2xl bg-white/5 border border-white/10"
                >
                  <stat.icon className="w-5 h-5 text-emerald-400 mb-2" />
                  <p className="text-white font-semibold">{stat.value}</p>
                  <p className="text-white/40 text-xs">{stat.label}</p>
                </motion.div>
              ))}
            </div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="p-6 rounded-3xl bg-white/5 border border-white/10"
          >
            <h2 className="text-white font-semibold mb-4">Reward Tiers</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {tiers.map((tier, i) => (
                <motion.div
                  key={tier.name}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.35 + i * 0.05 }}
                  className={`p-4 rounded-2xl bg-gradient-to-br ${tier.color} ${
                    stats.tier === tier.name ? 'ring-2 ring-white' : 'opacity-70'
                  }`}
                >
                  <p className="text-white font-bold text-lg">{tier.name}</p>
                  <p className="text-white/80 text-sm">{tier.referrals} refs</p>
                  <p className="text-white font-semibold mt-2">{tier.reward} reward</p>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-6 p-6 rounded-3xl bg-white/5 border border-white/10"
          >
            <h2 className="text-white font-semibold mb-4">How It Works</h2>
            <div className="space-y-4">
              {[
                { step: 1, title: "Share Your Link", desc: "Copy and share your unique referral link with friends" },
                { step: 2, title: "Friends Swap", desc: "When they use Privacy Swap, you earn rewards" },
                { step: 3, title: "Earn Rewards", desc: "Get a percentage of fees from every swap they make" },
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-sm shrink-0">
                    {item.step}
                  </div>
                  <div>
                    <p className="text-white font-medium">{item.title}</p>
                    <p className="text-white/50 text-sm">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}
