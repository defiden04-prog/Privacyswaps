"use client";

import { TransactionLog } from "@/lib/privacy-swap/types";
import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface LogPanelProps {
  logs: TransactionLog[];
}

const LogPanel = ({ logs }: LogPanelProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const getLogTypeStyle = (type: TransactionLog['type']) => {
    switch (type) {
      case 'deposit':
        return 'text-blue-500';
      case 'withdraw':
        return 'text-green-500';
      case 'note_created':
        return 'text-purple-500';
      case 'error':
        return 'text-red-500';
      default:
        return 'text-[#575B5C]';
    }
  };

  const getStatusBadge = (status: TransactionLog['status']) => {
    switch (status) {
      case 'success':
        return (
          <span className="px-2 py-0.5 text-[10px] rounded-full bg-green-100 text-green-600">
            Success
          </span>
        );
      case 'error':
        return (
          <span className="px-2 py-0.5 text-[10px] rounded-full bg-red-100 text-red-600">
            Error
          </span>
        );
      case 'pending':
        return (
          <motion.span 
            animate={{ opacity: [1, 0.5, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="px-2 py-0.5 text-[10px] rounded-full bg-yellow-100 text-yellow-600"
          >
            Pending
          </motion.span>
        );
    }
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ 
        duration: 0.6, 
        ease: [0.25, 0.46, 0.45, 0.94],
        delay: 0.6 
      }}
      className="w-full max-w-[486px] mx-auto mt-4"
    >
      <motion.div 
        className="bg-[#1417191A] rounded-3xl backdrop-blur-[15px] p-3"
        whileHover={{ boxShadow: "0 10px 40px rgba(0,0,0,0.1)" }}
      >
        <div className="bg-white rounded-[20px] p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-['PolySans'] text-base font-semibold text-off-black">
              Transaction Log
            </h3>
            <motion.span 
              key={logs.length}
              initial={{ scale: 1.2 }}
              animate={{ scale: 1 }}
              className="text-xs text-[#575B5C]"
            >
              {logs.length} event{logs.length !== 1 ? 's' : ''}
            </motion.span>
          </div>
          
          <div 
            ref={scrollRef}
            className="h-[200px] overflow-y-auto space-y-2 pr-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent"
          >
            {logs.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center justify-center h-full text-sm text-[#575B5C]"
              >
                <p>No transactions yet. Create a note to get started.</p>
              </motion.div>
            ) : (
              <AnimatePresence mode="popLayout">
                {logs.map((log, index) => (
                  <motion.div 
                    key={log.id}
                    initial={{ opacity: 0, x: -20, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 20, scale: 0.95 }}
                    transition={{ 
                      duration: 0.3,
                      delay: index * 0.05
                    }}
                    layout
                    className="p-3 bg-[#F4F6F9] rounded-xl border border-off-black/5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-semibold uppercase ${getLogTypeStyle(log.type)}`}>
                            {log.type.replace('_', ' ')}
                          </span>
                          {getStatusBadge(log.status)}
                        </div>
                        <p className="text-sm text-off-black break-words">
                          {log.message}
                        </p>
                        {log.txSignature && (
                          <motion.a
                            whileHover={{ x: 2 }}
                            href={`https://explorer.solana.com/tx/${log.txSignature}?cluster=devnet`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block mt-1 text-xs text-blue-500 hover:text-blue-600 truncate max-w-full"
                          >
                            {log.txSignature.slice(0, 20)}...
                          </motion.a>
                        )}
                        {log.amount && (
                          <p className="text-xs text-[#575B5C] mt-1">
                            Amount: {log.amount}
                          </p>
                        )}
                      </div>
                      <span className="text-[10px] text-[#575B5C] whitespace-nowrap">
                        {formatTime(log.timestamp)}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default LogPanel;