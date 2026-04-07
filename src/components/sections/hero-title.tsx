"use client";

import React from 'react';
import { motion } from 'framer-motion';

const HeroTitle = () => {
  return (
    <section className="pt-[100px] md:pt-[71px] pb-10">
      <div className="text-center m-0 p-0">
        <motion.h1 
          initial={{ opacity: 0, y: 40, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ 
            duration: 0.8, 
            ease: [0.25, 0.46, 0.45, 0.94],
            delay: 0.2
          }}
          className="m-0 p-0 font-display font-medium text-[85px] leading-[65px] md:leading-[60px] tracking-[-0.02em] text-center whitespace-pre-line !whitespace-pre-line !text-white"
        >
          Privacy swap 

        </motion.h1>
      </div>
    </section>
  );
};

export default HeroTitle;