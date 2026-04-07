import TelegramBot from "node-telegram-bot-api";

// Initialize mock DB records for tracking referrals 
const users: Record<string, { total_volume: number; total_fees: number }> = {};
const referrals: Record<string, string> = {};

const bot = new TelegramBot(process.env.BOT_TOKEN || 'YOUR_BOT_TOKEN_HERE', { polling: false });

export async function registerReferral(user: string, referrer: string) {
  referrals[user] = referrer;
  console.log(`Registered referral: ${user} -> ${referrer}`);
}

bot.onText(/\/start (.+)/, async (msg, match) => {
  if (!match) return;
  const ref = match[1];
  const user = msg.from?.id.toString();
  
  if (user) {
    await registerReferral(user, ref);
    bot.sendMessage(msg.chat.id, "Referral linked ✅ Start trading with your private devnet link!");
  }
});

console.log("PrivacySwap Telegram Bot initialized for local devnet testing...");
