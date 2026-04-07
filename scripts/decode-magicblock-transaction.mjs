import { readFileSync } from 'node:fs';
import { Transaction, VersionedTransaction } from '@solana/web3.js';

const inputPath = process.argv[2];

if (!inputPath) {
  console.error('Usage: node scripts/decode-magicblock-transaction.mjs <json-file>');
  process.exit(1);
}

const payload = JSON.parse(readFileSync(inputPath, 'utf8'));
const serialized = payload.transaction ?? payload?.data?.transactions?.[0]?.transaction;

if (!serialized) {
  console.error('No serialized transaction found in input');
  process.exit(1);
}

const bytes = Buffer.from(serialized, 'base64');

function summarizeLegacy(tx) {
  const message = tx.compileMessage();
  return {
    version: 'legacy',
    accountKeys: message.accountKeys.map((key) => key.toBase58()),
    instructions: message.instructions.map((ix) => ({
      programIdIndex: ix.programIdIndex,
      accountKeyIndexes: ix.accounts,
      dataLength: ix.data.length,
      dataBase64: Buffer.from(ix.data).toString('base64'),
      dataHex: Buffer.from(ix.data).toString('hex'),
    })),
  };
}

function summarizeVersioned(tx) {
  return {
    version: tx.version,
    accountKeys: tx.message.staticAccountKeys.map((key) => key.toBase58()),
    instructions: tx.message.compiledInstructions.map((ix) => ({
      programIdIndex: ix.programIdIndex,
      accountKeyIndexes: ix.accountKeyIndexes,
      dataLength: ix.data.length,
      dataBase64: Buffer.from(ix.data).toString('base64'),
      dataHex: Buffer.from(ix.data).toString('hex'),
    })),
    addressTableLookups: tx.message.addressTableLookups,
  };
}

try {
  const tx = VersionedTransaction.deserialize(bytes);
  console.log(JSON.stringify(summarizeVersioned(tx), null, 2));
} catch {
  const tx = Transaction.from(bytes);
  console.log(JSON.stringify(summarizeLegacy(tx), null, 2));
}
