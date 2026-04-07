"use client";

import React from 'react';
import { FileText, Send } from 'lucide-react';
import { motion } from 'framer-motion';

const FooterSocial = () => {
  const iconVariants = {
    hidden: { opacity: 0, x: 50, scale: 0.8 },
    visible: (i: number) => ({
      opacity: 1,
      x: 0,
      scale: 1,
      transition: {
        delay: 0.6 + i * 0.1,
        duration: 0.5,
        ease: [0.25, 0.46, 0.45, 0.94]
      }
    })
  };

  return (
    <div className="fixed right-2 md:right-10 bottom-20 md:bottom-24 z-[90] pointer-events-auto">
      <div className="flex justify-center items-center gap-3">
        {/* GitBook Docs */}
        <motion.a
          custom={0}
          initial="hidden"
          animate="visible"
          variants={iconVariants}
          whileHover={{ scale: 1.15, rotate: 10, y: -3 }}
          whileTap={{ scale: 0.95 }}
          href="https://privacy-swap.gitbook.io/privacy-swap/"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex h-10 w-10 items-center justify-center rounded-full bg-off-black hover:bg-[#333] transition-colors"
          title="Documentation"
        >
          <FileText className="h-4 w-4 text-white" />
        </motion.a>

          {/* Twitter/X */}
          <motion.a
            custom={1}
          initial="hidden"
          animate="visible"
          variants={iconVariants}
          whileHover={{ scale: 1.15, rotate: 10, y: -3 }}
          whileTap={{ scale: 0.95 }}
          href="https://x.com/Privacyswap"
          target="_blank"
          rel="noopener noreferrer"
          className="group relative flex h-10 w-10 items-center justify-center rounded-full bg-off-black hover:bg-[#333] transition-colors"
          title="Twitter"
        >
          <img
            alt="X social icon"
            src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/x-social-default-15-7.svg"
            className="block h-3.5 w-3.5 group-hover:hidden"
          />
          <img
            alt="X social icon on hover"
            src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/x-social-hover-16-8.svg"
            className="hidden h-3.5 w-3.5 group-hover:block"
          />
        </motion.a>
        
          {/* Telegram */}
          <motion.a
            custom={2}
          initial="hidden"
          animate="visible"
          variants={iconVariants}
          whileHover={{ scale: 1.15, rotate: -10, y: -3 }}
          whileTap={{ scale: 0.95 }}
          href="https://t.me/theprivacyswap"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex h-10 w-10 items-center justify-center rounded-full bg-off-black hover:bg-[#333] transition-colors"
          title="Telegram"
        >
          <Send className="h-4 w-4 text-white" />
        </motion.a>
      </div>
    </div>
  );
};

export default FooterSocial;