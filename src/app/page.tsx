"use client";

import { useState, useCallback } from "react";
import BackgroundDecorations from "@/components/sections/background-decorations";
import HeaderNavigation from "@/components/sections/header-navigation";
import NetworkIndicator from "@/components/sections/network-indicator";
import HeroTitle from "@/components/sections/hero-title";
import PrivacySwapInterface from "@/components/sections/privacy-swap-interface";
import LogPanel from "@/components/sections/log-panel";
import FooterSocial from "@/components/sections/footer-social";
import CopyrightFooter from "@/components/sections/copyright-footer";
import { TransactionLog } from "@/lib/privacy-swap/types";

export default function Home() {
  const [logs, setLogs] = useState<TransactionLog[]>([]);

  const addLog = useCallback((log: Omit<TransactionLog, 'id' | 'timestamp'>) => {
    const newLog: TransactionLog = {
      ...log,
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date()
    };
    setLogs(prev => [...prev, newLog]);
  }, []);

  return (
    <div className="relative min-h-screen">
      <BackgroundDecorations />
      
      <HeaderNavigation />
      
      <NetworkIndicator />
      
      <main className="relative z-10 flex flex-col items-center px-2 md:px-10 pb-32">
        <HeroTitle />
        
        <PrivacySwapInterface onLog={addLog} />
        
        <LogPanel logs={logs} />
      </main>
      
      <FooterSocial />
      
      <CopyrightFooter />
    </div>
  );
}