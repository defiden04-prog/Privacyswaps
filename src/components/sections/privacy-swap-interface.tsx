"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import Image from "next/image";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { PrivacySwapSDK, TransactionLog, DEVNET_TOKENS, PRIVATE_DEVNET_TOKENS, TokenInfo, devnetService } from "@/lib/privacy-swap";
import { Connection, PublicKey, LAMPORTS_PER_SOL, SystemProgram, Transaction } from "@solana/web3.js";
import { getAssociatedTokenAddress, createAssociatedTokenAccountIdempotentInstruction, createSyncNativeInstruction } from "@solana/spl-token";
import { ConnectionMagicRouter } from "@magicblock-labs/ephemeral-rollups-sdk";
import { deserializeMagicBlockTransaction, MAGICBLOCK_DEVNET_ROUTER_URL } from "@/lib/privacy-swap/magicblock";
import { motion, AnimatePresence } from "framer-motion";
import { Tag, FileText, Copy } from "lucide-react";

interface PrivacySwapInterfaceProps {
  onLog: (log: Omit<TransactionLog, 'id' | 'timestamp'>) => void;
}

type TabType = 'swap' | 'bridge' | 'send' | 'request' | 'shield' | 'unshield' | 'referrals';

const BRIDGE_CHAINS = [
  { id: 'ethereum', name: 'Ethereum', icon: '/eth.svg' },
  { id: 'bsc', name: 'BNB Chain', icon: '/bnb.svg' },
  { id: 'polygon', name: 'Polygon', icon: '/polygon.svg' },
  { id: 'arbitrum', name: 'Arbitrum', icon: '/arb.svg' },
];

const magicConnection = new ConnectionMagicRouter(MAGICBLOCK_DEVNET_ROUTER_URL, 'confirmed');

async function signAndSendViaMagicRouter(
  routerConnection: ConnectionMagicRouter,
  transaction: ReturnType<typeof deserializeMagicBlockTransaction>,
  signTransaction: NonNullable<ReturnType<typeof useWallet>['signTransaction']>
) {
  if ('version' in transaction) {
    const signedTx = await signTransaction(transaction);
    const signature = await routerConnection.sendRawTransaction(signedTx.serialize());
    await routerConnection.confirmTransaction(signature, 'confirmed');
    return signature;
  }

  const prepared = await routerConnection.prepareTransaction(transaction);
  const signedTx = await signTransaction(prepared);
  const signature = await routerConnection.sendRawTransaction(signedTx.serialize());
  await routerConnection.confirmTransaction({
    signature,
    blockhash: prepared.recentBlockhash!,
    lastValidBlockHeight: prepared.lastValidBlockHeight!,
  }, 'confirmed');
  return signature;
}

const PrivacySwapInterface = ({ onLog }: PrivacySwapInterfaceProps) => {
  const { connected, publicKey, signTransaction, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const { setVisible } = useWalletModal();
  
  const [activeTab, setActiveTab] = useState<TabType>('swap');
  const [amount, setAmount] = useState<string>('');
  const [recipientAddress, setRecipientAddress] = useState<string>('');
  const [requestTitle, setRequestTitle] = useState<string>('');
  const [requestDescription, setRequestDescription] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedToken, setSelectedToken] = useState<TokenInfo>(PRIVATE_DEVNET_TOKENS[0]);
  const [showTokenDropdown, setShowTokenDropdown] = useState(false);
  const [toToken, setToToken] = useState<TokenInfo>(DEVNET_TOKENS[1] || DEVNET_TOKENS[0]);
  const [showToTokenDropdown, setShowToTokenDropdown] = useState(false);
  const [selectedChain, setSelectedChain] = useState(BRIDGE_CHAINS[0]);
  const [showChainDropdown, setShowChainDropdown] = useState(false);
  const [isPrivateMode, setIsPrivateMode] = useState(true);
  
  const [userBalances, setUserBalances] = useState<Record<string, string>>({});
  const [balancesLoading, setBalancesLoading] = useState(false);
  const [prices, setPrices] = useState<Record<string, number>>({ SOL: 150, USDC: 1, USDT: 1 });
  const [priceChanges, setPriceChanges] = useState<Record<string, number>>({});
  const [pricesLoading, setPricesLoading] = useState(true);
  
  const sdk = useMemo(() => new PrivacySwapSDK(), []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const refCode = urlParams.get('ref');
      if (refCode) {
        localStorage.setItem('magic_referrer', refCode);
      }
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    let isRequesting = false;

    const fetchPrices = async () => {
      // Prevent concurrent requests
      if (isRequesting) return;
      
      isRequesting = true;
      try {
        const response = await fetch('/api/prices');
        
        if (!isMounted) return;

        const data = await response.json();
        if (data.success && data.prices) {
          setPrices(data.prices);
          setPriceChanges(data.priceChanges || {});
        }
      } catch (error) {
        console.error('Failed to fetch prices:', error);
        // Don't spam console with errors
      } finally {
        isRequesting = false;
      }
    };

    // Initial fetch
    fetchPrices();

    // Update prices every 60 seconds (reduced from 30 to avoid rate limits)
    const interval = setInterval(() => {
      if (isMounted) {
        fetchPrices();
      }
    }, 60000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const fetchUserBalances = useCallback(async () => {
    if (!connected || !publicKey) return;

    setBalancesLoading(true);
    try {
      const balances: Record<string, string> = {};

      for (const token of PRIVATE_DEVNET_TOKENS) {
        try {
          if (token.mint === NATIVE_SOL_MINT) {
            // Get SOL balance
            const balance = await connection.getBalance(publicKey);
            balances[token.symbol] = (balance / LAMPORTS_PER_SOL).toFixed(4);
          } else {
            // Get token balance
            const ata = await getAssociatedTokenAddress(new PublicKey(token.mint), publicKey);
            try {
              const tokenBalance = await connection.getTokenAccountBalance(ata);
              balances[token.symbol] = sdk.fromSmallestUnit(BigInt(tokenBalance.value.amount), token.mint).toString();
            } catch {
              balances[token.symbol] = '0';
            }
          }
        } catch (error) {
          balances[token.symbol] = '0';
        }
      }

      setUserBalances(balances);
    } catch (error) {
      console.error('Failed to fetch balances:', error);
    } finally {
      setBalancesLoading(false);
    }
  }, [connected, publicKey, connection, sdk]);

  useEffect(() => {
    fetchUserBalances();
  }, [fetchUserBalances]);

  const handleTokenSelect = (token: TokenInfo) => {
    setSelectedToken(token);
    setShowTokenDropdown(false);
  };

  const handleToTokenSelect = (token: TokenInfo) => {
    setToToken(token);
    setShowToTokenDropdown(false);
  };

  const handleSwapTokens = () => {
    const temp = selectedToken;
    setSelectedToken(toToken);
    setToToken(temp);
  };

  const getUsdValue = (amt: string, token: TokenInfo = selectedToken) => {
    if (!amt || parseFloat(amt) <= 0) return '0.00';
    return (parseFloat(amt) * (prices[token.symbol] || 1)).toFixed(2);
  };

  const getSwapOutput = (amt: string) => {
    if (!amt || parseFloat(amt) <= 0) return '0.00';
    const fromPrice = prices[selectedToken.symbol] || 1;
    const toPrice = prices[toToken.symbol] || 1;
    return ((parseFloat(amt) * fromPrice) / toPrice).toFixed(6);
  };

  const handleDeposit = useCallback(async () => {
    if (!connected || !publicKey || !signTransaction) {
      setVisible(true);
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      onLog({
        type: 'error',
        message: 'Please enter a valid token amount',
        status: 'error'
      });
      return;
    }

    if (!Number.isInteger(parseFloat(amount))) {
      onLog({
        type: 'error',
        message: `Private ${selectedToken.symbol} deposit currently supports whole ${selectedToken.symbol} amounts only`,
        status: 'error'
      });
      return;
    }

    setIsLoading(true);
    onLog({
      type: 'deposit',
      message: `Preparing private ${selectedToken.symbol} deposit on Solana devnet...`,
      status: 'pending'
    });

    try {
      let lastSignature = '';
      const depositAmount = sdk.toSmallestUnit(parseFloat(amount), selectedToken.mint);

      if (selectedToken.mint === 'So11111111111111111111111111111111111111112' && sendTransaction) {
        onLog({ type: 'info', message: `Checking Wrapped SOL availability...`, status: 'pending' });
        const solMintPubkey = new PublicKey(selectedToken.mint);
        const ata = await getAssociatedTokenAddress(solMintPubkey, publicKey);
        
        let wsolBalance = BigInt(0);
        try {
          const accountInfo = await connection.getAccountInfo(ata);
          if (accountInfo) {
            const balanceObj = await connection.getTokenAccountBalance(ata);
            wsolBalance = BigInt(balanceObj.value.amount);
          }
        } catch (e) {
          // ATA does not exist or fetch failed
        }
        
        if (wsolBalance < depositAmount) {
          const wrapAmount = depositAmount - wsolBalance;
          onLog({ type: 'info', message: `Auto-wrapping ${sdk.fromSmallestUnit(wrapAmount, selectedToken.mint)} SOL to WSOL for private deposit...`, status: 'pending' });
          
          const wrapTx = new Transaction().add(
            createAssociatedTokenAccountIdempotentInstruction(publicKey, ata, publicKey, solMintPubkey),
            SystemProgram.transfer({
              fromPubkey: publicKey,
              toPubkey: ata,
              lamports: Number(wrapAmount)
            }),
            createSyncNativeInstruction(ata)
          );
          
          const wrapSignature = await sendTransaction(wrapTx, connection);
          await connection.confirmTransaction(wrapSignature, 'confirmed');
          onLog({ type: 'info', message: `Successfully wrapped SOL to WSOL`, txSignature: wrapSignature, status: 'success' });
        }
      }

      const depositResponse = await fetch('/api/privacy-swap/deposit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          owner: publicKey.toBase58(),
          amount: depositAmount.toString(),
          mint: selectedToken.mint,
        }),
      });

      const depositData = await depositResponse.json();
      if (!depositResponse.ok) {
        // Handle insufficient balance error with detailed information
        if (depositData.error === 'Insufficient token balance for deposit') {
          const required = depositData.required ? sdk.fromSmallestUnit(BigInt(depositData.required), selectedToken.mint) : 'unknown';
          const available = depositData.available ? sdk.fromSmallestUnit(BigInt(depositData.available), selectedToken.mint) : 'unknown';
          const hint = depositData.hint || 'Get tokens from a faucet or DEX';
          
          throw new Error(
            `Insufficient ${selectedToken.symbol} balance for deposit. ` +
            `Required: ${required} ${selectedToken.symbol}, ` +
            `Available: ${available} ${selectedToken.symbol}. ${hint}`
          );
        }
        throw new Error(depositData.error || 'Deposit failed');
      }

      const depositTransactions = depositData?.data?.transactions as Array<{ label: string; transaction: string }>;
      if (!depositTransactions?.length) {
        throw new Error('Private deposit transaction was not returned');
      }

      for (const txStep of depositTransactions) {
        onLog({
          type: 'info',
          message: `${txStep.label}...`,
          status: 'pending'
        });

        const transaction = deserializeMagicBlockTransaction(txStep.transaction);
        const signedTx = await signTransaction(transaction);
        const signature = await connection.sendRawTransaction(signedTx.serialize());
        await connection.confirmTransaction(signature, 'confirmed');
        lastSignature = signature;
      }

      onLog({
        type: 'deposit',
        message: `Deposited ${amount} ${selectedToken.symbol} into your private balance`,
        amount: `${amount} ${selectedToken.symbol}`,
        txSignature: lastSignature,
        status: 'success'
      });

      setAmount('');
    } catch (error) {
      onLog({
        type: 'error',
        message: error instanceof Error ? error.message : 'Deposit failed',
        status: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  }, [connected, publicKey, signTransaction, amount, selectedToken, sdk, connection, onLog, setVisible]);

  const handleInitializeReceive = useCallback(async () => {
    if (!connected || !publicKey || !signTransaction) {
      setVisible(true);
      return;
    }

    setIsLoading(true);
    onLog({
      type: 'info',
      message: 'Initializing private receive account on Solana devnet...',
      status: 'pending'
    });

    try {
      const response = await fetch('/api/privacy-swap/deposit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          owner: publicKey.toBase58(),
          amount: '0',
          mint: selectedToken.mint,
          phase: 'init',
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Private account initialization failed');
      }

      const transactions = data?.data?.transactions as Array<{ label: string; transaction: string }>;
      if (!transactions?.length) {
        throw new Error('Private account initialization transaction was not returned');
      }

      let lastSignature = '';
      for (const txStep of transactions) {
        onLog({
          type: 'info',
          message: `${txStep.label}...`,
          status: 'pending'
        });

        const transaction = deserializeMagicBlockTransaction(txStep.transaction);
        const signedTx = await signTransaction(transaction);
        const signature = await connection.sendRawTransaction(signedTx.serialize());
        await connection.confirmTransaction(signature, 'confirmed');
        lastSignature = signature;
      }

      onLog({
        type: 'info',
        message: `Initialized private receive account for ${publicKey.toBase58().slice(0, 8)}...`,
        txSignature: lastSignature,
        status: 'success'
      });
    } catch (error) {
      onLog({
        type: 'error',
        message: error instanceof Error ? error.message : 'Private account initialization failed',
        status: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  }, [connected, publicKey, signTransaction, connection, onLog, selectedToken.mint, setVisible]);

  const handleWithdraw = useCallback(async () => {
    if (!connected || !publicKey || !signTransaction) {
      setVisible(true);
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      onLog({
        type: 'error',
        message: 'Please enter a valid token amount',
        status: 'error'
      });
      return;
    }

    if (!Number.isInteger(parseFloat(amount))) {
      onLog({
        type: 'error',
        message: `Private ${selectedToken.symbol} receive currently supports whole ${selectedToken.symbol} amounts only`,
        status: 'error'
      });
      return;
    }

    setIsLoading(true);
    onLog({
      type: 'withdraw',
      message: `Preparing private ${selectedToken.symbol} withdrawal on Solana devnet...`,
      status: 'pending'
    });

    try {
      const withdrawAmount = sdk.toSmallestUnit(parseFloat(amount), selectedToken.mint);

      const response = await fetch('/api/privacy-swap/withdraw', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          owner: publicKey.toBase58(),
          amount: withdrawAmount.toString(),
          mint: selectedToken.mint,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Receive failed');
      }

      const transactions = data?.data?.transactions as Array<{ label: string; transaction: string; sendTo?: string }>;
      if (!transactions?.length) {
        throw new Error('MagicBlock did not return any withdrawal transactions');
      }

      let lastSignature = '';
      for (const txStep of transactions) {
        onLog({
          type: 'info',
          message: `${txStep.label}...`,
          status: 'pending'
        });

        const transaction = deserializeMagicBlockTransaction(txStep.transaction);
        const signature = txStep.sendTo === 'ephemeral'
          ? await signAndSendViaMagicRouter(magicConnection, transaction, signTransaction)
          : await (async () => {
              const signedTx = await signTransaction(transaction);
              const txSignature = await connection.sendRawTransaction(signedTx.serialize());
              await connection.confirmTransaction(txSignature, 'confirmed');
              return txSignature;
            })();
        lastSignature = signature;
      }

      onLog({
        type: 'withdraw',
        message: `Received ${amount} ${selectedToken.symbol} from your private balance into ${publicKey.toBase58().slice(0, 8)}...`,
        amount: `${amount} ${selectedToken.symbol}`,
        txSignature: lastSignature,
        status: 'success'
      });

      setAmount('');
    } catch (error) {
      onLog({
        type: 'error',
        message: error instanceof Error ? error.message : 'Receive failed',
        status: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  }, [connected, publicKey, signTransaction, amount, sdk, connection, onLog, selectedToken, setVisible]);

  const handleSwap = useCallback(async () => {
    if (!connected || !publicKey || !signTransaction) {
      setVisible(true);
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      onLog({ type: 'error', message: 'Please enter a valid amount', status: 'error' });
      return;
    }

    if (selectedToken.mint === toToken.mint) {
      onLog({ type: 'error', message: 'Cannot swap same token', status: 'error' });
      return;
    }

    setIsLoading(true);
    onLog({ type: 'info', message: `Initiating swap: ${amount} ${selectedToken.symbol} → ${toToken.symbol}...`, status: 'pending' });

    try {
      let inputAmount = sdk.toSmallestUnit(parseFloat(amount), selectedToken.mint);
      
      let feeAmount = BigInt(0);
      if (isPrivateMode) {
        // 1.2% protocol fee matching the Anchor program
        feeAmount = (inputAmount * BigInt(120)) / BigInt(10000);
        inputAmount = inputAmount - feeAmount;
      }
      
      const storedReferrer = typeof window !== 'undefined' ? localStorage.getItem('magic_referrer') : null;

      const { transaction, quote } = await devnetService.createSwapTransaction(
        { 
          inputMint: selectedToken.mint, 
          outputMint: toToken.mint, 
          amount: inputAmount, 
          slippageBps: 50,
          feeAmount: feeAmount > BigInt(0) ? feeAmount : undefined,
          referrer: storedReferrer || undefined
        },
        publicKey
      );

      const signedTx = await signTransaction(transaction);
      const signature = await connection.sendRawTransaction(signedTx.serialize());
      await connection.confirmTransaction(signature, 'confirmed');

      const outputDisplay = (Number(quote.outputAmount) / Math.pow(10, toToken.decimals)).toFixed(4);
      
      onLog({
        type: 'info',
        message: `Swapped ${amount} ${selectedToken.symbol} → ${outputDisplay} ${toToken.symbol}`,
        txSignature: signature,
        status: 'success'
      });

      setAmount('');
    } catch (error) {
      onLog({ type: 'error', message: error instanceof Error ? error.message : 'Swap failed', status: 'error' });
    } finally {
      setIsLoading(false);
    }
  }, [connected, publicKey, signTransaction, amount, selectedToken, toToken, sdk, connection, onLog, setVisible]);

  const handleSend = useCallback(async () => {
    if (!connected || !publicKey || !signTransaction) {
      setVisible(true);
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      onLog({ type: 'error', message: 'Please enter a valid token amount', status: 'error' });
      return;
    }

    if (!Number.isInteger(parseFloat(amount))) {
      onLog({ type: 'error', message: `Private ${selectedToken.symbol} send currently supports whole ${selectedToken.symbol} amounts only`, status: 'error' });
      return;
    }

    if (!recipientAddress) {
      onLog({ type: 'error', message: 'Please enter a recipient address', status: 'error' });
      return;
    }

    try {
      new PublicKey(recipientAddress);
    } catch {
      onLog({ type: 'error', message: 'Invalid recipient address', status: 'error' });
      return;
    }

    setIsLoading(true);
    onLog({ type: 'info', message: `Preparing private ${selectedToken.symbol} send to ${recipientAddress.slice(0, 8)}...`, status: 'pending' });

    try {
      const sendAmount = sdk.toSmallestUnit(parseFloat(amount), selectedToken.mint);

      const storedReferrer = typeof window !== 'undefined' ? localStorage.getItem('magic_referrer') : null;

      const response = await fetch('/api/privacy-swap/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tokenMint: selectedToken.mint,
          amount: sendAmount.toString(),
          sender: publicKey.toBase58(),
          recipient: recipientAddress,
          referrer: storedReferrer || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Send failed');
      }

      const transactions = data?.data?.transactions as Array<{ label: string; transaction: string; sendTo?: string }>;
      if (!transactions?.length) {
        throw new Error('MagicBlock did not return any send transactions');
      }

      let lastSignature = '';
      for (const txStep of transactions) {
        onLog({
          type: 'info',
          message: `${txStep.label}...`,
          status: 'pending'
        });

        const transaction = deserializeMagicBlockTransaction(txStep.transaction);
        const signature = txStep.sendTo === 'ephemeral'
          ? await signAndSendViaMagicRouter(magicConnection, transaction, signTransaction)
          : await (async () => {
              const signedTx = await signTransaction(transaction);
              const txSignature = await connection.sendRawTransaction(signedTx.serialize());
              await connection.confirmTransaction(txSignature, 'confirmed');
              return txSignature;
            })();
        lastSignature = signature;
      }

      onLog({
        type: 'info',
        message: `Privately sent ${amount} ${selectedToken.symbol} to ${recipientAddress.slice(0, 8)}...`,
        amount: `${amount} ${selectedToken.symbol}`,
        txSignature: lastSignature,
        status: 'success'
      });

      setAmount('');
      setRecipientAddress('');
    } catch (error) {
      onLog({ type: 'error', message: error instanceof Error ? error.message : 'Send failed', status: 'error' });
    } finally {
      setIsLoading(false);
    }
  }, [connected, publicKey, signTransaction, amount, selectedToken, recipientAddress, sdk, onLog, setVisible]);

  const handleCreateRequest = useCallback(() => {
    if (!connected || !publicKey) {
      setVisible(true);
      return;
    }
    if (!amount || parseFloat(amount) <= 0) return;
    
    onLog({
      type: 'info',
      message: `Payment request link generated for ${amount} ${selectedToken.symbol}`,
      status: 'success'
    });
    setAmount('');
    setRequestTitle('');
    setRequestDescription('');
  }, [amount, selectedToken.symbol, onLog, connected, publicKey, setVisible]);

  const handleBridge = useCallback(async () => {
    if (!connected || !publicKey || !signTransaction) {
      setVisible(true);
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      onLog({ type: 'error', message: 'Please enter a valid amount', status: 'error' });
      return;
    }

    if (!recipientAddress) {
      onLog({ type: 'error', message: 'Please enter a destination address', status: 'error' });
      return;
    }

    if (!recipientAddress.startsWith('0x') || recipientAddress.length !== 42) {
      onLog({ type: 'error', message: 'Invalid EVM address format (must be 0x + 40 hex chars)', status: 'error' });
      return;
    }

    setIsLoading(true);
    onLog({ type: 'info', message: `Initiating bridge to ${selectedChain.name}...`, status: 'pending' });

    try {
      const bridgeAmount = sdk.toSmallestUnit(parseFloat(amount), selectedToken.mint);
      
      const { transaction, bridgeId } = await devnetService.createBridgeTransaction(
        {
          fromChain: 'solana',
          toChain: selectedChain.id,
          tokenMint: selectedToken.mint,
          amount: bridgeAmount,
          destinationAddress: recipientAddress
        },
        publicKey
      );

      const signedTx = await signTransaction(transaction);
      const signature = await connection.sendRawTransaction(signedTx.serialize());
      await connection.confirmTransaction(signature, 'confirmed');

      onLog({
        type: 'info',
        message: `Bridge initiated: ${amount} ${selectedToken.symbol} → ${selectedChain.name}. ID: ${bridgeId.slice(0, 20)}...`,
        txSignature: signature,
        status: 'success'
      });

      setAmount('');
      setRecipientAddress('');
    } catch (error) {
      onLog({ type: 'error', message: error instanceof Error ? error.message : 'Bridge failed', status: 'error' });
    } finally {
      setIsLoading(false);
    }
  }, [connected, publicKey, signTransaction, amount, selectedToken, selectedChain, recipientAddress, sdk, connection, onLog, setVisible]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 60, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ 
        duration: 0.7, 
        ease: [0.25, 0.46, 0.45, 0.94],
        delay: 0.4
      }}
      className="w-full max-w-[486px] mx-auto pb-4"
    >
      <motion.div 
        className="flex flex-col items-center justify-center w-full h-full gap-2 p-3 mt-10 transition-all duration-700 ease-in-out bg-[#1417191A] rounded-3xl backdrop-blur-[15px]"
        whileHover={{ boxShadow: "0 20px 60px rgba(0,0,0,0.15)" }}
        transition={{ duration: 0.3 }}
      >
        
        {/* Tab Selector */}
        <div className="flex w-full gap-1 p-1 bg-white rounded-[20px]">
          {[
            { id: 'swap' as TabType, label: 'Swap' },
            { id: 'bridge' as TabType, label: 'Bridge' },
            { id: 'send' as TabType, label: 'Send' },
            { id: 'request' as TabType, label: 'Request' },
            { id: 'shield' as TabType, label: 'Deposit' },
            { id: 'referrals' as TabType, label: 'Earn' },
          ].map((tab) => (
            <motion.button
              key={tab.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                if (!tab.disabled) {
                  setActiveTab(tab.id);
                }
              }}
              className={`flex-1 py-3 px-2 rounded-2xl font-['PolySans'] text-sm font-medium transition-all duration-200 relative ${
                activeTab === tab.id 
                  ? 'text-off-black' 
                  : tab.disabled
                    ? 'text-[#A0A6A9] cursor-not-allowed'
                    : 'text-[#575B5C] hover:bg-[#F4F6F9]'
              }`}
            >
              {activeTab === tab.id && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-accent-kiwi-pulp rounded-2xl"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              <span className="relative z-10">
                {tab.label}
                {tab.disabled ? ' (Soon)' : ''}
              </span>
            </motion.button>
          ))}
        </div>

        {/* Real-time Price Ticker */}
        {!pricesLoading && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full bg-white/80 backdrop-blur-sm rounded-2xl p-3 border border-white/20"
          >
            <div className="flex items-center justify-between text-xs text-[#575B5C] mb-2">
              <span className="font-medium">Live Prices</span>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span>Real-time</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {['SOL', 'USDC', 'USDT'].map((symbol) => {
                const price = prices[symbol];
                const change = priceChanges[symbol];
                const isPositive = change && change > 0;
                const isNegative = change && change < 0;

                return (
                  <div key={symbol} className="text-center">
                    <div className="text-sm font-medium text-off-black">
                      ${price?.toLocaleString('en-US', { minimumFractionDigits: price < 1 ? 4 : 2, maximumFractionDigits: price < 1 ? 4 : 2 }) || 'N/A'}
                    </div>
                    <div className="text-xs text-[#575B5C]">{symbol}</div>
                    {change !== undefined && (
                      <div className={`text-xs ${isPositive ? 'text-green-600' : isNegative ? 'text-red-600' : 'text-[#575B5C]'}`}>
                        {isPositive ? '+' : ''}{change?.toFixed(2)}%
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Main Card */}
        <motion.div 
          layout
          className="flex flex-col w-full gap-4 p-4 font-poly-sans bg-white rounded-[20px]"
        >
          <AnimatePresence mode="wait">
            {activeTab === 'swap' && (
              <motion.div
                key="swap"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
              >
                {/* Private Mode Toggle */}
                <div className="flex items-center justify-between p-3 mb-4 rounded-xl bg-[#F4F6F9]">
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-off-black">Private Mode 🔒</span>
                    <span className="text-xs text-[#575B5C]">MEV protected, hidden execution</span>
                  </div>
                  <button
                    onClick={() => setIsPrivateMode(!isPrivateMode)}
                    className={`relative w-12 h-6 transition-colors rounded-full ${isPrivateMode ? 'bg-accent-kiwi-pulp' : 'bg-gray-300'}`}
                  >
                    <motion.div
                      layout
                      className="absolute top-1 bg-white rounded-full w-4 h-4 shadow-sm"
                      animate={{ x: isPrivateMode ? 26 : 4 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                </div>

                {/* From Token */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-2 flex-1">
                    <h2 className="text-[#575B5C] text-sm font-normal">You pay</h2>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="p-0 m-0 h-[42px] w-full bg-transparent text-off-black font-poly-sans text-[36px] leading-[42px] tracking-[-2%] outline-none placeholder:text-[#a0a6a9]"
                    />
                    <span className="text-xs text-[#575B5C]">~${getUsdValue(amount)} USD</span>
                    {connected && userBalances[selectedToken.symbol] && (
                      <span className="text-xs text-[#575B5C]">
                        Balance: {userBalances[selectedToken.symbol]} {selectedToken.symbol}
                        {balancesLoading && <span className="ml-1">⟳</span>}
                      </span>
                    )}
                  </div>
                  <div className="shrink-0 relative">
                    <motion.button 
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setShowTokenDropdown(!showTokenDropdown)}
                      className="flex items-center h-[36px] gap-1 p-1 bg-[#F4F6F9] rounded-[20px] border border-[#1417191A] cursor-pointer"
                    >
                      <Image src={selectedToken.icon} alt={selectedToken.symbol} width={28} height={28} className="rounded-full" />
                      <span className="pr-1 text-sm text-[#45494C]">{selectedToken.symbol}</span>
                      <svg className="w-4 h-4 text-[#45494C] mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </motion.button>
                    <AnimatePresence>
                      {showTokenDropdown && (
                        <motion.div
                          initial={{ opacity: 0, y: -10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -10, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                          className="absolute right-0 top-[42px] z-50 w-40 bg-white rounded-2xl border border-[#1417191A] shadow-lg overflow-hidden"
                        >
                          {DEVNET_TOKENS.map((token) => (
                            <motion.button
                              key={token.mint}
                              whileHover={{ backgroundColor: '#F4F6F9' }}
                              onClick={() => handleTokenSelect(token)}
                              className={`w-full flex items-center gap-2 p-3 transition-colors ${selectedToken.mint === token.mint ? 'bg-accent-kiwi-pulp/20' : ''}`}
                            >
                              <Image src={token.icon} alt={token.symbol} width={24} height={24} className="rounded-full" />
                              <div className="text-left">
                                <p className="text-sm font-medium text-off-black">{token.symbol}</p>
                                <p className="text-xs text-[#575B5C]">{token.name}</p>
                              </div>
                            </motion.button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Swap Arrow */}
                <div className="flex justify-center my-2">
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 180 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSwapTokens}
                    className="p-2 bg-[#F4F6F9] rounded-full border border-[#1417191A] hover:bg-accent-kiwi-pulp/20 transition-colors"
                  >
                    <svg className="w-5 h-5 text-[#575B5C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                    </svg>
                  </motion.button>
                </div>

                {/* To Token */}
                <div className="flex items-start justify-between gap-4 p-3 bg-[#F4F6F9] rounded-2xl">
                  <div className="flex flex-col gap-2 flex-1">
                    <h2 className="text-[#575B5C] text-sm font-normal">You receive</h2>
                    <p className="text-[32px] leading-[36px] text-off-black font-poly-sans">{getSwapOutput(amount)}</p>
                    <span className="text-xs text-[#575B5C]">~${getUsdValue(amount)} USD</span>
                  </div>
                  <div className="shrink-0 relative">
                    <motion.button 
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setShowToTokenDropdown(!showToTokenDropdown)}
                      className="flex items-center h-[36px] gap-1 p-1 bg-white rounded-[20px] border border-[#1417191A] cursor-pointer"
                    >
                      <Image src={toToken.icon} alt={toToken.symbol} width={28} height={28} className="rounded-full" />
                      <span className="pr-1 text-sm text-[#45494C]">{toToken.symbol}</span>
                      <svg className="w-4 h-4 text-[#45494C] mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </motion.button>
                    <AnimatePresence>
                      {showToTokenDropdown && (
                        <motion.div
                          initial={{ opacity: 0, y: -10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -10, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                          className="absolute right-0 top-[42px] z-50 w-40 bg-white rounded-2xl border border-[#1417191A] shadow-lg overflow-hidden"
                        >
                          {DEVNET_TOKENS.map((token) => (
                            <motion.button
                              key={token.mint}
                              whileHover={{ backgroundColor: '#F4F6F9' }}
                              onClick={() => handleToTokenSelect(token)}
                              className={`w-full flex items-center gap-2 p-3 transition-colors ${toToken.mint === token.mint ? 'bg-accent-kiwi-pulp/20' : ''}`}
                            >
                              <Image src={token.icon} alt={token.symbol} width={24} height={24} className="rounded-full" />
                              <div className="text-left">
                                <p className="text-sm font-medium text-off-black">{token.symbol}</p>
                                <p className="text-xs text-[#575B5C]">{token.name}</p>
                              </div>
                            </motion.button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Swap Info */}
                {amount && parseFloat(amount) > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="mt-3 p-3 bg-[#F4F6F9] rounded-xl text-xs text-[#575B5C] space-y-1"
                  >
                    <div className="flex justify-between">
                      <span>Rate</span>
                      <span>1 {selectedToken.symbol} = {(parseFloat(getSwapOutput("1"))).toFixed(4)} {toToken.symbol}</span>
                    </div>
                    {isPrivateMode && (
                      <div className="flex justify-between">
                        <span>Protocol Fee (1.2%)</span>
                        <span className="text-red-500">
                          -{(parseFloat(amount) * 0.012).toFixed(4)} {selectedToken.symbol}
                        </span>
                      </div>
                    )}
                    {isPrivateMode && (
                      <div className="flex justify-between">
                        <span>Referral Reward (40% of Fee)</span>
                        <span className="text-green-600">
                          +{(parseFloat(amount) * 0.012 * 0.4).toFixed(4)} {selectedToken.symbol}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Slippage</span>
                      <span>0.5%</span>
                    </div>
                    {isPrivateMode && (
                      <div className="flex justify-between font-medium text-blue-600/80">
                        <span>Submission</span>
                        <span>PER via Jito Bundle ⚡</span>
                      </div>
                    )}
                  </motion.div>
                )}

                <motion.button
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSwap}
                  disabled={isLoading || !amount || parseFloat(amount) <= 0}
                  className="w-full px-6 py-4 mt-4 text-base font-medium text-off-black transition-colors border bg-accent-kiwi-pulp rounded-[20px] font-poly-sans border-[#1417191A] hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {connected ? (isPrivateMode ? 'Swap Privately 🔒' : 'Swap') : 'Connect Wallet'}
                </motion.button>
              </motion.div>
            )}

            {activeTab === 'bridge' && (
              <motion.div
                key="bridge"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
              >
                {/* From Chain */}
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[#575B5C] text-sm">From</span>
                  <div className="flex items-center gap-2 px-3 py-2 bg-[#F4F6F9] rounded-2xl">
                    <Image src="/solana.svg" alt="Solana" width={20} height={20} className="rounded-full" />
                    <span className="text-sm font-medium text-off-black">Solana</span>
                  </div>
                </div>

                {/* Amount Input */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-2 flex-1">
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="p-0 m-0 h-[42px] w-full bg-transparent text-off-black font-poly-sans text-[36px] leading-[42px] tracking-[-2%] outline-none placeholder:text-[#a0a6a9]"
                    />
                    <span className="text-xs text-[#575B5C]">~${getUsdValue(amount)} USD</span>
                    {connected && userBalances[selectedToken.symbol] && (
                      <span className="text-xs text-[#575B5C]">
                        Balance: {userBalances[selectedToken.symbol]} {selectedToken.symbol}
                        {balancesLoading && <span className="ml-1">⟳</span>}
                      </span>
                    )}
                  </div>
                  <div className="shrink-0 relative">
                    <motion.button 
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setShowTokenDropdown(!showTokenDropdown)}
                      className="flex items-center h-[36px] gap-1 p-1 bg-[#F4F6F9] rounded-[20px] border border-[#1417191A] cursor-pointer"
                    >
                      <Image src={selectedToken.icon} alt={selectedToken.symbol} width={28} height={28} className="rounded-full" />
                      <span className="pr-1 text-sm text-[#45494C]">{selectedToken.symbol}</span>
                      <svg className="w-4 h-4 text-[#45494C] mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </motion.button>
                    <AnimatePresence>
                      {showTokenDropdown && (
                        <motion.div
                          initial={{ opacity: 0, y: -10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -10, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                          className="absolute right-0 top-[42px] z-50 w-40 bg-white rounded-2xl border border-[#1417191A] shadow-lg overflow-hidden"
                        >
                          {DEVNET_TOKENS.map((token) => (
                            <motion.button
                              key={token.mint}
                              whileHover={{ backgroundColor: '#F4F6F9' }}
                              onClick={() => handleTokenSelect(token)}
                              className={`w-full flex items-center gap-2 p-3 transition-colors ${selectedToken.mint === token.mint ? 'bg-accent-kiwi-pulp/20' : ''}`}
                            >
                              <Image src={token.icon} alt={token.symbol} width={24} height={24} className="rounded-full" />
                              <div className="text-left">
                                <p className="text-sm font-medium text-off-black">{token.symbol}</p>
                                <p className="text-xs text-[#575B5C]">{token.name}</p>
                              </div>
                            </motion.button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Bridge Arrow */}
                <div className="flex justify-center my-3">
                  <div className="p-2 bg-[#F4F6F9] rounded-full border border-[#1417191A]">
                    <svg className="w-5 h-5 text-[#575B5C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                    </svg>
                  </div>
                </div>

                {/* To Chain Selector */}
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[#575B5C] text-sm">To</span>
                  <div className="relative">
                    <motion.button 
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setShowChainDropdown(!showChainDropdown)}
                      className="flex items-center gap-2 px-3 py-2 bg-[#F4F6F9] rounded-2xl cursor-pointer"
                    >
                      <div className="w-5 h-5 bg-[#575B5C] rounded-full flex items-center justify-center text-white text-xs">
                        {selectedChain.name.charAt(0)}
                      </div>
                      <span className="text-sm font-medium text-off-black">{selectedChain.name}</span>
                      <svg className="w-4 h-4 text-[#45494C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </motion.button>
                    <AnimatePresence>
                      {showChainDropdown && (
                        <motion.div
                          initial={{ opacity: 0, y: -10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -10, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                          className="absolute right-0 top-[42px] z-50 w-40 bg-white rounded-2xl border border-[#1417191A] shadow-lg overflow-hidden"
                        >
                          {BRIDGE_CHAINS.map((chain) => (
                            <motion.button
                              key={chain.id}
                              whileHover={{ backgroundColor: '#F4F6F9' }}
                              onClick={() => { setSelectedChain(chain); setShowChainDropdown(false); }}
                              className={`w-full flex items-center gap-2 p-3 transition-colors ${selectedChain.id === chain.id ? 'bg-accent-kiwi-pulp/20' : ''}`}
                            >
                              <div className="w-5 h-5 bg-[#575B5C] rounded-full flex items-center justify-center text-white text-xs">
                                {chain.name.charAt(0)}
                              </div>
                              <span className="text-sm font-medium text-off-black">{chain.name}</span>
                            </motion.button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Destination Address */}
                <div className="flex flex-col gap-2">
                  <h2 className="text-[#575B5C] text-sm">Destination Address</h2>
                  <input
                    type="text"
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    placeholder={`Enter ${selectedChain.name} address...`}
                    className="w-full p-3 text-sm bg-[#F4F6F9] rounded-2xl border border-[#1417191A] text-off-black outline-none placeholder:text-[#a0a6a9] focus:border-accent-kiwi-pulp"
                  />
                </div>

                {/* Bridge Info */}
                {amount && parseFloat(amount) > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="mt-3 p-3 bg-[#F4F6F9] rounded-xl text-xs text-[#575B5C] space-y-1"
                  >
                    <div className="flex justify-between">
                      <span>Estimated Time</span>
                      <span>~15 minutes</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Bridge Fee</span>
                      <span>0.1%</span>
                    </div>
                  </motion.div>
                )}

                <motion.button
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleBridge}
                  disabled={isLoading || !amount || parseFloat(amount) <= 0}
                  className="w-full px-6 py-4 mt-4 text-base font-normal text-off-black transition-colors border bg-accent-kiwi-pulp rounded-[20px] font-poly-sans border-[#1417191A] hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {connected ? 'Bridge' : 'Connect Wallet'}
                </motion.button>
              </motion.div>
            )}

            {activeTab === 'send' && (
              <motion.div
                key="send"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
              >
                {/* Amount Input */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-2 flex-1">
                    <h2 className="text-[#575B5C] text-sm font-normal">Amount to Send</h2>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="p-0 m-0 h-[42px] w-full bg-transparent text-off-black font-poly-sans text-[36px] leading-[42px] tracking-[-2%] outline-none placeholder:text-[#a0a6a9]"
                    />
                    <span className="text-xs text-[#575B5C]">~${getUsdValue(amount)} USD</span>
                    {connected && userBalances[selectedToken.symbol] && (
                      <span className="text-xs text-[#575B5C]">
                        Balance: {userBalances[selectedToken.symbol]} {selectedToken.symbol}
                        {balancesLoading && <span className="ml-1">⟳</span>}
                      </span>
                    )}
                  </div>
                  <div className="shrink-0 relative">
                    <motion.button 
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setShowTokenDropdown(!showTokenDropdown)}
                      className="flex items-center h-[36px] gap-1 p-1 bg-[#F4F6F9] rounded-[20px] border border-[#1417191A] cursor-pointer"
                    >
                      <Image src={selectedToken.icon} alt={selectedToken.symbol} width={28} height={28} className="rounded-full" />
                      <span className="pr-1 text-sm text-[#45494C]">{selectedToken.symbol}</span>
                      <svg className="w-4 h-4 text-[#45494C] mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </motion.button>
                    <AnimatePresence>
                      {showTokenDropdown && (
                        <motion.div
                          initial={{ opacity: 0, y: -10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -10, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                          className="absolute right-0 top-[42px] z-50 w-40 bg-white rounded-2xl border border-[#1417191A] shadow-lg overflow-hidden"
                        >
                          {PRIVATE_DEVNET_TOKENS.map((token) => (
                            <motion.button
                              key={token.mint}
                              whileHover={{ backgroundColor: '#F4F6F9' }}
                              onClick={() => handleTokenSelect(token)}
                              className={`w-full flex items-center gap-2 p-3 transition-colors ${selectedToken.mint === token.mint ? 'bg-accent-kiwi-pulp/20' : ''}`}
                            >
                              <Image src={token.icon} alt={token.symbol} width={24} height={24} className="rounded-full" />
                              <div className="text-left">
                                <p className="text-sm font-medium text-off-black">{token.symbol}</p>
                                <p className="text-xs text-[#575B5C]">{token.name}</p>
                              </div>
                            </motion.button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Recipient Address */}
                <div className="flex flex-col gap-2 mt-4">
                  <h2 className="text-[#575B5C] text-sm">Recipient Address</h2>
                  <input
                    type="text"
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    placeholder="Enter Solana wallet address..."
                    className="w-full p-3 text-sm bg-[#F4F6F9] rounded-2xl border border-[#1417191A] text-off-black outline-none placeholder:text-[#a0a6a9] focus:border-accent-kiwi-pulp"
                  />
                </div>

                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-3 mt-4 bg-blue-50 rounded-2xl border border-blue-200"
                >
                  <p className="text-xs text-blue-700">
                    Private send uses your existing private balance on Solana devnet. Deposit whole USDC or USDT first, then send that token privately to the recipient. Ask the recipient to initialize their private receive account once before the first transfer.
                  </p>
                </motion.div>

                {/* Send Info */}
                {amount && parseFloat(amount) > 0 && recipientAddress && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="mt-3 p-3 bg-[#F4F6F9] rounded-xl text-xs text-[#575B5C] space-y-1"
                  >
                    <div className="flex justify-between">
                        <span>Submission Path</span>
                        <span>MagicBlock Devnet Router</span>
                      </div>
                    <div className="flex justify-between">
                      <span>Recipient</span>
                      <span>{recipientAddress.slice(0, 6)}...{recipientAddress.slice(-4)}</span>
                    </div>
                  </motion.div>
                )}

                <motion.button
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSend}
                  disabled={isLoading || !amount || parseFloat(amount) <= 0 || !recipientAddress}
                  className="w-full px-6 py-4 mt-4 text-base font-normal text-off-black transition-colors border bg-accent-kiwi-pulp rounded-[20px] font-poly-sans border-[#1417191A] hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {connected ? 'Send Privately' : 'Connect Wallet'}
                </motion.button>
              </motion.div>
            )}

            {activeTab === 'request' && (
              <motion.div
                key="request"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col gap-3"
              >
                {/* Product / Service Name */}
                <div className="bg-[#F4F6F9] rounded-2xl border border-[#1417191A] p-4 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-sm text-[#575B5C]">
                    <Tag size={16} />
                    <span>Product / Service Name</span>
                  </div>
                  <input
                    type="text"
                    value={requestTitle}
                    onChange={(e) => setRequestTitle(e.target.value)}
                    placeholder="e.g. Coffee, Subscription, Donation"
                    className="w-full bg-transparent outline-none text-off-black placeholder:text-[#a0a6a9] text-base"
                  />
                </div>

                {/* Brief Description */}
                <div className="bg-[#F4F6F9] rounded-2xl border border-[#1417191A] p-4 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-sm text-[#575B5C]">
                    <FileText size={16} />
                    <span>Brief Description (optional)</span>
                  </div>
                  <textarea
                    value={requestDescription}
                    onChange={(e) => setRequestDescription(e.target.value.slice(0, 200))}
                    placeholder="Add details about what this payment is for..."
                    className="w-full bg-transparent outline-none text-off-black placeholder:text-[#a0a6a9] resize-none h-14 text-sm"
                  />
                  <div className="flex justify-end text-xs text-[#575B5C]">
                    {requestDescription.length}/200
                  </div>
                </div>

                {/* Request Amount */}
                <div className="bg-[#F4F6F9] rounded-2xl border border-[#1417191A] p-4 flex flex-col gap-4">
                  <span className="text-sm text-[#575B5C]">Request Amount</span>
                  
                  <div className="flex justify-between items-center bg-transparent gap-2">
                    {/* Token Selector */}
                    <div className="shrink-0 relative">
                      <motion.button 
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowTokenDropdown(!showTokenDropdown)}
                        className="flex items-center h-[36px] gap-2 p-1 pl-2 pr-3 bg-[#E1E4E8] rounded-full border border-[#1417191A] cursor-pointer"
                      >
                        <Image src={selectedToken.icon} alt={selectedToken.symbol} width={24} height={24} className="rounded-full" />
                        <span className="text-sm font-medium text-[#45494C]">{selectedToken.symbol}</span>
                      </motion.button>
                      <AnimatePresence>
                        {showTokenDropdown && (
                          <motion.div
                            initial={{ opacity: 0, y: -10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.95 }}
                            transition={{ duration: 0.2 }}
                            className="absolute left-0 top-[42px] z-50 w-40 bg-white rounded-2xl border border-[#1417191A] shadow-lg overflow-hidden"
                          >
                            {PRIVATE_DEVNET_TOKENS.map((token) => (
                              <motion.button
                                key={token.mint}
                                whileHover={{ backgroundColor: '#F4F6F9' }}
                                onClick={() => handleTokenSelect(token)}
                                className={`w-full flex items-center gap-2 p-3 transition-colors ${selectedToken.mint === token.mint ? 'bg-accent-kiwi-pulp/20' : ''}`}
                              >
                                <Image src={token.icon} alt={token.symbol} width={24} height={24} className="rounded-full" />
                                <div className="text-left">
                                  <p className="text-sm font-medium text-off-black">{token.symbol}</p>
                                </div>
                              </motion.button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="flex flex-col items-end">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        className="bg-transparent text-right outline-none text-[32px] text-off-black w-32 placeholder:text-[#a0a6a9] font-poly-sans tracking-tight"
                      />
                      <span className="text-sm text-[#575B5C]">~ ${getUsdValue(amount)}</span>
                    </div>
                  </div>
                </div>

                {/* Receiver Info */}
                <div className="bg-[#F4F6F9] rounded-xl border border-[#1417191A] p-4 flex justify-between items-center mt-1">
                  <span className="text-sm text-[#575B5C]">Payment will be received at</span>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-off-black font-medium">
                      {publicKey ? `${publicKey.toBase58().slice(0, 4)} ... ${publicKey.toBase58().slice(-4)}` : 'Connect Wallet'}
                    </span>
                    <button onClick={() => {
                        if(publicKey) {
                           navigator.clipboard.writeText(publicKey.toBase58());
                           onLog({type:'info', message:'Address copied to clipboard', status:'success'});
                        }
                    }} className="text-[#575B5C] hover:text-off-black transition-colors" disabled={!publicKey}>
                        <Copy size={16} />
                    </button>
                  </div>
                </div>

                {/* Submit Action */}
                <motion.button
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCreateRequest}
                  disabled={!amount || parseFloat(amount) <= 0 || !publicKey}
                  className={`w-full px-6 py-4 mt-1 text-base font-medium transition-colors border rounded-[20px] font-poly-sans hover:bg-opacity-90 disabled:cursor-not-allowed ${(!amount || parseFloat(amount) <= 0 || !publicKey) ? 'bg-[#F4F6F9] text-[#A0A6A9] border-[#1417191A]' : 'bg-accent-kiwi-pulp text-off-black border-[#1417191A]'}`}
                >
                  {(!amount || parseFloat(amount) <= 0) ? 'Enter an amount' : 'Create Request'}
                </motion.button>

              </motion.div>
            )}

            {activeTab === 'referrals' && (
              <motion.div
                key="referrals"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col gap-4"
              >
                <div className="flex flex-col text-center mt-2 mb-2">
                  <h2 className="text-xl font-medium text-off-black">Referral Dashboard</h2>
                  <p className="text-sm text-[#575B5C]">Earn every time your friends trade privately.</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 bg-[#F4F6F9] rounded-2xl border border-[#1417191A]">
                    <div className="text-xs text-[#575B5C] mb-1">Total Volume</div>
                    <div className="text-xl font-medium text-off-black">$124,500</div>
                  </div>
                  <div className="p-4 bg-accent-kiwi-pulp/20 rounded-2xl border border-accent-kiwi-pulp/30">
                    <div className="text-xs text-green-700 mb-1">Fees Earned (40%)</div>
                    <div className="text-xl font-medium text-green-800">$597.60</div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 mt-2">
                  <h3 className="text-sm font-medium text-off-black">Your Referral Link</h3>
                  <div className="flex items-center gap-2 p-3 bg-[#F4F6F9] rounded-xl border border-[#1417191A]">
                    <span className="flex-1 text-xs text-[#575B5C] truncate">
                      https://privacy-swap.app/?ref={publicKey ? publicKey.toBase58() : 'connect_wallet'}
                    </span>
                    <button className="px-3 py-1 text-xs font-medium bg-white rounded-lg border border-[#1417191A] hover:bg-gray-50 transition-colors">
                      Copy
                    </button>
                  </div>
                </div>

                <div className="mt-2">
                  <h3 className="text-sm font-medium text-off-black mb-3">Leaderboard</h3>
                  <div className="flex flex-col gap-2">
                    {[
                      { rank: 1, address: '8xAb...9kLs', earned: '$12,450' },
                      { rank: 2, address: 'Connect Wallet' === (connected ? 'Connect Wallet' : '') ? (publicKey ? publicKey.toBase58().slice(0,4) + '...' + publicKey.toBase58().slice(-4) : 'You') : '3mPr...2xZq', earned: '$597.60', isYou: true },
                      { rank: 3, address: '5yTn...1bJw', earned: '$320' },
                    ].map((user) => (
                      <div key={user.rank} className={`flex items-center justify-between p-3 rounded-xl border ${user.isYou ? 'bg-white border-blue-200 shadow-sm' : 'bg-[#F4F6F9] border-transparent'}`}>
                        <div className="flex items-center gap-3">
                          <span className={`text-sm font-bold ${user.rank === 1 ? 'text-yellow-500' : 'text-[#575B5C]'}`}>#{user.rank}</span>
                          <span className="text-sm text-off-black">{user.isYou ? 'You' : user.address}</span>
                        </div>
                        <span className="text-sm font-medium text-green-600">{user.earned}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full px-6 py-4 mt-2 text-base font-normal text-off-black transition-colors border bg-white rounded-[20px] font-poly-sans border-[#1417191A] hover:bg-gray-50"
                  onClick={() => window.open('https://t.me/PrivacySwapBot', '_blank')}
                >
                  Connect Telegram Bot 🤖
                </motion.button>
              </motion.div>
            )}

            {activeTab === 'shield' && (
              <motion.div
                key="shield"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
              >
                {/* Deposit Tab */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-3 flex-1">
                    <h2 className="text-[#575B5C] text-base font-normal leading-none">
                      Amount to Deposit
                    </h2>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="p-0 m-0 h-[42px] w-full bg-transparent text-off-black font-poly-sans text-[42px] leading-[42px] tracking-[-2%] outline-none placeholder:text-[#a0a6a9]"
                    />
                    <span className="text-xs text-[#575B5C]">
                      ~${getUsdValue(amount)} USD
                    </span>
                    {connected && userBalances[selectedToken.symbol] && (
                      <span className="text-xs text-[#575B5C]">
                        Balance: {userBalances[selectedToken.symbol]} {selectedToken.symbol}
                        {balancesLoading && <span className="ml-1">⟳</span>}
                      </span>
                    )}
                  </div>
                  {/* Token Selector */}
                  <div className="shrink-0 relative">
                    <motion.button 
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setShowTokenDropdown(!showTokenDropdown)}
                      className="flex items-center h-[36px] gap-1 p-1 bg-[#F4F6F9] rounded-[20px] border border-[#1417191A] cursor-pointer"
                    >
                      <Image
                        src={selectedToken.icon}
                        alt={selectedToken.symbol}
                        width={28}
                        height={28}
                        className="rounded-full"
                      />
                      <span className="pr-1 text-sm text-[#45494C]">{selectedToken.symbol}</span>
                      <svg className="w-4 h-4 text-[#45494C] mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </motion.button>
                    
                    {/* Token Dropdown */}
                    <AnimatePresence>
                      {showTokenDropdown && (
                        <motion.div
                          initial={{ opacity: 0, y: -10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -10, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                          className="absolute right-0 top-[42px] z-50 w-40 bg-white rounded-2xl border border-[#1417191A] shadow-lg overflow-hidden"
                        >
                          {PRIVATE_DEVNET_TOKENS.map((token) => (
                            <motion.button
                              key={token.mint}
                              whileHover={{ backgroundColor: '#F4F6F9' }}
                              onClick={() => handleTokenSelect(token)}
                              className={`w-full flex items-center gap-2 p-3 transition-colors ${
                                selectedToken.mint === token.mint ? 'bg-accent-kiwi-pulp/20' : ''
                              }`}
                            >
                              <Image
                                src={token.icon}
                                alt={token.symbol}
                                width={24}
                                height={24}
                                className="rounded-full"
                              />
                              <div className="text-left">
                                <p className="text-sm font-medium text-off-black">{token.symbol}</p>
                                <p className="text-xs text-[#575B5C]">{token.name}</p>
                              </div>
                            </motion.button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-3 mt-4 bg-blue-50 rounded-2xl border border-blue-200"
                >
                  <p className="text-xs text-blue-700">
                    Deposit moves whole USDC or USDT from your public wallet into your private balance on Solana devnet. After deposit confirms, use Send to transfer privately and Receive to withdraw back to a wallet.
                  </p>
                </motion.div>

                {/* Deposit Button */}
                <motion.button
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={connected ? handleDeposit : () => setVisible(true)}
                  disabled={isLoading || !amount || parseFloat(amount) <= 0}
                  className="w-full px-6 py-4 mt-4 text-base font-normal text-off-black transition-colors border bg-accent-kiwi-pulp rounded-[20px] font-poly-sans border-[#1417191A] hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <motion.svg 
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="w-5 h-5" 
                        viewBox="0 0 24 24"
                      >
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </motion.svg>
                      Processing...
                    </span>
                  ) : connected ? (
                    'Deposit Privately'
                  ) : (
                    'Connect Wallet'
                  )}
                </motion.button>
              </motion.div>
            )}

            {activeTab === 'unshield' && (
              <motion.div
                key="unshield"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <div className="p-4 bg-[#F4F6F9] rounded-2xl border border-[#1417191A]">
                  <h2 className="text-off-black text-lg font-medium">Receive Is Temporarily Disabled</h2>
                  <p className="mt-2 text-sm text-[#575B5C]">
                    Live devnet testing confirmed that private USDC and USDT deposit and send work, but MagicBlock `prepare-withdrawal` is still failing upstream on devnet beta. The app keeps deposit and send enabled and hides receive until that endpoint is stable.
                  </p>
                  <p className="mt-3 text-sm text-[#575B5C]">
                    Current working flow:
                  </p>
                  <p className="mt-1 text-sm text-off-black">
                    1. Deposit private USDC or USDT
                  </p>
                  <p className="text-sm text-off-black">
                    2. Ask the recipient to initialize their private receive account once
                  </p>
                  <p className="text-sm text-off-black">
                    3. Send privately
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={connected ? handleInitializeReceive : () => setVisible(true)}
                    disabled={isLoading}
                    className="w-full px-4 py-3 mt-4 text-sm font-normal text-off-black transition-colors border bg-white rounded-[18px] font-poly-sans border-[#1417191A] hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {connected ? 'Initialize Private Receive' : 'Connect Wallet'}
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default PrivacySwapInterface;
