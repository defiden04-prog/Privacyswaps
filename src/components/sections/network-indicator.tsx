"use client";

import React from 'react';
import { motion } from 'framer-motion';

const NetworkIndicator = () => {
  return (
    <motion.div 
      initial={{ opacity: 0, x: -50, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ 
        duration: 0.6, 
        ease: [0.25, 0.46, 0.45, 0.94],
        delay: 0.5 
      }}
      className="fixed bottom-20 left-2 z-[90] pointer-events-auto md:bottom-24 md:left-10"
    >
      <motion.div 
        whileHover={{ scale: 1.05, y: -2 }}
        className="rounded-2xl border border-[#1417191a] bg-white/90 px-4 py-3 shadow-lg backdrop-blur-sm"
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <motion.div 
              animate={{ 
                scale: [1, 1.2, 1],
                opacity: [1, 0.7, 1]
              }}
              transition={{ 
                duration: 2, 
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="h-2 w-2 rounded-full bg-kiwi-pulp"
            />
            <span className="font-['PolySans'] text-sm font-semibold text-off-black">
              Devnet
            </span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default NetworkIndicator;