"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { FileText, Send, Wallet, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const HeaderNavigation = () => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { connected, publicKey, disconnect, wallet, select, wallets } = useWallet();
  const { setVisible } = useWalletModal();

  const toggleDropdown = () => setIsDropdownOpen((prev) => !prev);

  const handleConnectWallet = () => {
    setVisible(true);
    setIsDropdownOpen(false);
  };

  const handleDisconnect = async () => {
    await disconnect();
    setIsDropdownOpen(false);
  };

  const handleSelectWallet = (walletName: string) => {
    const selectedWallet = wallets.find((w) => w.adapter.name === walletName);
    if (selectedWallet) {
      select(selectedWallet.adapter.name);
      setIsDropdownOpen(false);
    }
  };

  const shortenAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
      dropdownRef.current &&
      !dropdownRef.current.contains(event.target as Node))
      {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  const socialIconVariants = {
    hidden: { opacity: 0, y: -20, scale: 0.8 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        delay: i * 0.1,
        duration: 0.5,
        ease: [0.25, 0.46, 0.45, 0.94]
      }
    })
  };

  return (
    <>
      {/* Social Links Bar - Above Header */}
      <div className="fixed top-2 left-1/2 -translate-x-1/2 z-[95] pointer-events-auto">
        <div className="flex items-center gap-2">
          {/* GitBook Docs */}
          <motion.a
            custom={0}
            initial="hidden"
            animate="visible"
            variants={socialIconVariants}
            whileHover={{ scale: 1.1, rotate: 5 }}
            whileTap={{ scale: 0.95 }}
            href="https://privacy-swap.gitbook.io/privacy-swap/"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex h-8 w-8 items-center justify-center rounded-full bg-off-black/80 hover:bg-off-black transition-colors"
            title="Documentation">

            <FileText className="h-3.5 w-3.5 text-white" />
          </motion.a>

            {/* Twitter/X */}
            <motion.a
              custom={1}
            initial="hidden"
            animate="visible"
            variants={socialIconVariants}
            whileHover={{ scale: 1.1, rotate: 5 }}
            whileTap={{ scale: 0.95 }}
            href="https://x.com/Privacyswap"
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex h-8 w-8 items-center justify-center rounded-full bg-off-black/80 hover:bg-off-black transition-colors"
            title="Twitter">

            <img
              alt="X social icon"
              src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/x-social-default-15-7.svg"
              className="block h-3 w-3 group-hover:hidden" />

            <img
              alt="X social icon on hover"
              src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/x-social-hover-16-8.svg"
              className="hidden h-3 w-3 group-hover:block" />

          </motion.a>
          
            {/* Telegram */}
              <motion.a
                custom={2}
              initial="hidden"
              animate="visible"
              variants={socialIconVariants}
              whileHover={{ scale: 1.1, rotate: -5 }}
              whileTap={{ scale: 0.95 }}
              href="https://t.me/theprivacyswap"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex h-8 w-8 items-center justify-center rounded-full bg-off-black/80 hover:bg-off-black transition-colors"
              title="Telegram">

              <Send className="h-3.5 w-3.5 text-white" />
            </motion.a>

            {/* Portfolio */}
            <Link href="/portfolio">
              <motion.div
                custom={3}
                initial="hidden"
                animate="visible"
                variants={socialIconVariants}
                whileHover={{ scale: 1.1, rotate: 5 }}
                whileTap={{ scale: 0.95 }}
                className="group flex h-8 w-8 items-center justify-center rounded-full bg-off-black/80 hover:bg-off-black transition-colors cursor-pointer"
                title="Portfolio"
              >
                <Wallet className="h-3.5 w-3.5 text-white" />
              </motion.div>
            </Link>

            {/* Referral */}
            <Link href="/referral">
              <motion.div
                custom={4}
                initial="hidden"
                animate="visible"
                variants={socialIconVariants}
                whileHover={{ scale: 1.1, rotate: -5 }}
                whileTap={{ scale: 0.95 }}
                className="group flex h-8 w-8 items-center justify-center rounded-full bg-off-black/80 hover:bg-off-black transition-colors cursor-pointer"
                title="Referral"
              >
                <Users className="h-3.5 w-3.5 text-white" />
              </motion.div>
            </Link>
          </div>
        </div>

      <header className="fixed inset-x-0 top-0 z-[80] h-[88px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.3 }}
        className="fixed left-2 top-6 z-[90] pointer-events-auto md:left-10"
      >
        <Link href="/" className="flex items-center gap-3">
          <motion.div 
            whileHover={{ rotate: 360 }}
            transition={{ duration: 0.6 }}
            className="flex h-10 w-10 items-center justify-center"
          >
            <Image
              src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/render/image/public/document-uploads/ChatGPT-Image-Nov-13-2025-09_11_42-PM-1765809488147.png?width=8000&height=8000&resize=contain"
              alt="Privacy Swap Logo"
              width={40}
              height={40}
              className="rounded-lg"
            />
          </motion.div>
          <span className="font-['PolySans'] text-[22px] font-semibold !whitespace-pre-line !text-white">
            Privacy Swap
          </span>
        </Link>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, x: 50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.3 }}
        className="fixed right-2 top-6 z-[90] shrink-0 pointer-events-auto md:right-10"
      >
        <div className="relative" ref={dropdownRef}>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={toggleDropdown}
            className={`flex h-12 ${connected ? 'w-auto px-4' : 'w-[155px] px-3'} cursor-pointer items-center gap-1.5 rounded-2xl bg-off-black py-3 font-['PolySans'] text-sm font-normal leading-none tracking-[0.01em] text-white transition-colors duration-200 ease-in-out hover:bg-off-black/90`}>

            {connected && wallet ?
            <>
                <div className="w-2 h-2 rounded-full bg-accent-kiwi-pulp animate-pulse" />
                <span>{shortenAddress(publicKey?.toBase58() || '')}</span>
              </> :

            <>
                <Image
                src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/images/images_2.png"
                alt="Wallet"
                width={20}
                height={20} />

                <span>Connect Wallet</span>
              </>
            }
          </motion.button>

          <AnimatePresence>
            {isDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="absolute top-[calc(100%+16px)] right-[-8px] w-[282px] rounded-[20px] border border-off-black/10 bg-white/80 p-4 shadow-[0px_4px_12px_rgba(0,0,0,0.1)] backdrop-blur-sm"
              >

              {connected ?
              <>
                  <h3 className="mb-2 text-left font-['PolySans'] text-lg font-semibold leading-none text-foreground">
                    Wallet Connected
                  </h3>
                  <div className="mb-4 p-3 bg-[#F4F6F9] rounded-xl">
                    <p className="text-xs text-[#575B5C] mb-1">Address</p>
                    <p className="text-sm font-mono text-off-black break-all">
                      {publicKey?.toBase58()}
                    </p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleDisconnect}
                    className="w-full h-12 cursor-pointer rounded-2xl border border-red-500/20 bg-red-50 p-2 font-['PolySans'] text-sm font-normal leading-none text-red-600 transition-colors duration-200 hover:bg-red-100">
                    Disconnect Wallet
                  </motion.button>
                </> :

              <>
                  <h3 className="mb-4 text-left font-['PolySans'] text-lg font-semibold leading-none text-foreground">
                    Choose a wallet
                  </h3>
                  <div className="flex flex-col gap-2">
                    <motion.button
                      whileHover={{ scale: 1.02, x: 4 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSelectWallet('Solflare')}
                      className="flex h-14 w-[250px] cursor-pointer items-center gap-3 rounded-2xl border border-off-black/20 p-2 font-['PolySans'] text-sm font-normal leading-none transition-colors duration-200 hover:bg-[#E9ECF0] ease-[cubic-bezier(0.4,0,0.2,1)]">

                      <Image
                      src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/solflare-7-2.svg"
                      alt="Solflare"
                      width={40}
                      height={40}
                      className="rounded-lg" />

                      <span className="text-off-black">Solflare</span>
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02, x: 4 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSelectWallet('Phantom')}
                      className="flex h-14 w-[250px] cursor-pointer items-center gap-3 rounded-2xl border border-off-black/20 p-2 font-['PolySans'] text-sm font-normal leading-none transition-colors duration-200 hover:bg-[#E9ECF0] ease-[cubic-bezier(0.4,0,0.2,1)]">

                      <Image
                      src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/test-clones/94cc788c-c600-44bf-bf19-9740a487391c-3000-0fa3aa7b-dd47-4f8b-8e8a-51ab34c3b8af-orchids-page/assets/svgs/phantom-8-3.svg"
                      alt="Phantom"
                      width={40}
                      height={40}
                      className="rounded-lg" />

                      <span className="text-off-black">Phantom</span>
                    </motion.button>
                    <div className="mt-2 pt-2 border-t border-off-black/10">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleConnectWallet}
                        className="w-full h-10 cursor-pointer rounded-xl bg-accent-kiwi-pulp p-2 font-['PolySans'] text-sm font-normal leading-none text-off-black transition-colors duration-200 hover:bg-accent-hover">
                        More Wallets
                      </motion.button>
                    </div>
                  </div>
                </>
              }
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </>);

};

export default HeaderNavigation;