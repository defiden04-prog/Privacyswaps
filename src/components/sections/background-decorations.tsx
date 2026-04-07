"use client";

import Image from "next/image";
import { motion } from "framer-motion";

const BackgroundDecorations = () => {
  return (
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
  );
};

export default BackgroundDecorations;