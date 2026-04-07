/**
 * PrivacySwap - Test Withdraw Script
 * File: scripts/test-withdraw.ts
 * 
 * Demonstrates the full withdrawal (unshielding) flow via relayer
 */

import { 
  Connection, 
  Keypair, 
  PublicKey, 
  LAMPORTS_PER_SOL
} from '@solana/web3.js';
import * as nacl from 'tweetnacl';
import bs58 from 'bs58';

// Configuration
const DEVNET_RPC = 'https://api.devnet.solana.com';
const RELAYER_URL = 'http://localhost:3000/api/privacy-swap/withdraw';
const PROGRAM_ID = new PublicKey('PrivSwap111111111111111111111111111111111');

// SDK Functions
function parseNote(noteString: string) {
  const noteData = bs58.decode(noteString);
  
  const secret = noteData.slice(0, 32);
  const nullifier = noteData.slice(32, 64);
  const amountBytes = noteData.slice(64, 72);
  const mintBytes = noteData.slice(72);
  
  let amount = BigInt(0);
  for (let i = 0; i < 8; i++) {
    amount = (amount << BigInt(8)) | BigInt(amountBytes[i]);
  }
  
  const mint = new TextDecoder().decode(mintBytes);
  const commitment = computeCommitment(secret, nullifier);

  return {
    secret,
    nullifier,
    commitment,
    amount,
    mint,
    noteString
  };
}

function computeCommitment(secret: Uint8Array, nullifier: Uint8Array): Uint8Array {
  const combined = new Uint8Array(64);
  combined.set(secret, 0);
  combined.set(nullifier, 32);
  return nacl.hash(combined).slice(0, 32);
}

async function main() {
  console.log('🧪 PrivacySwap - Test Withdraw');
  console.log('=============================\n');

  // Example note (replace with actual note from deposit)
  const exampleNote = process.argv[2];
  
  if (!exampleNote) {
    console.log('Usage: npx ts-node test-withdraw.ts <NOTE_STRING>');
    console.log('');
    console.log('Example:');
    console.log('  npx ts-node test-withdraw.ts 4Kz7xY9...');
    console.log('');
    
    // Generate example for demonstration
    console.log('📝 Generating example note for demonstration...\n');
    
    const secret = nacl.randomBytes(32);
    const nullifier = nacl.randomBytes(32);
    const amount = BigInt(0.1 * LAMPORTS_PER_SOL);
    const mint = 'So11111111111111111111111111111111111111112';
    
    const noteData = new Uint8Array(72 + mint.length);
    noteData.set(secret, 0);
    noteData.set(nullifier, 32);
    
    const amountBytes = new Uint8Array(8);
    let tempAmount = amount;
    for (let i = 7; i >= 0; i--) {
      amountBytes[i] = Number(tempAmount & BigInt(0xff));
      tempAmount = tempAmount >> BigInt(8);
    }
    noteData.set(amountBytes, 64);
    noteData.set(new TextEncoder().encode(mint), 72);
    
    const demoNoteString = bs58.encode(noteData);
    console.log(`Demo Note: ${demoNoteString}`);
    return;
  }

  // Parse the note
  console.log('🔐 Parsing privacy note...');
  let note;
  try {
    note = parseNote(exampleNote);
    console.log(`   Amount: ${Number(note.amount) / LAMPORTS_PER_SOL} SOL`);
    console.log(`   Mint: ${note.mint}`);
    console.log(`   Commitment: ${bs58.encode(note.commitment)}`);
    console.log('');
  } catch (e) {
    console.log('❌ Invalid note format');
    return;
  }

  // Generate recipient address
  const recipient = Keypair.generate();
  console.log(`📬 Recipient: ${recipient.publicKey.toBase58()}\n`);

  // Prepare withdrawal request
  const notePreimage = bs58.encode(new Uint8Array([...note.secret, ...note.nullifier]));
  
  console.log('📡 Sending withdrawal request to relayer...');
  console.log(`   Relayer URL: ${RELAYER_URL}`);
  console.log('');

  const requestBody = {
    notePreimage,
    amount: note.amount.toString(),
    recipient: recipient.publicKey.toBase58(),
    mint: note.mint
  };

  console.log('📝 Request Body:');
  console.log(JSON.stringify(requestBody, null, 2));
  console.log('');

  // Send to relayer (if running locally)
  try {
    const response = await fetch(RELAYER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Withdrawal successful!');
      console.log(`   TX Signature: ${data.data?.txSignature || 'N/A'}`);
      console.log(`   Withdrawal ID: ${data.data?.withdrawalId || 'N/A'}`);
    } else {
      console.log('❌ Withdrawal failed:', data.error);
    }
  } catch (e) {
    console.log('⚠️  Could not connect to relayer.');
    console.log('   Make sure the Next.js server is running (npm run dev)');
    console.log('');
    console.log('📝 Manual cURL command:');
    console.log(`curl -X POST ${RELAYER_URL} \\`);
    console.log(`  -H "Content-Type: application/json" \\`);
    console.log(`  -d '${JSON.stringify(requestBody)}'`);
  }

  console.log('\n✅ Test withdrawal complete!');
}

main().catch(console.error);
