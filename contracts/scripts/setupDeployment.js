#!/usr/bin/env node

/**
 * Helper to convert Hedera ED25519 account to get an ECDSA address for smart contracts
 * 
 * NOTE: ED25519 keys CANNOT be directly converted to ECDSA!
 * You need to create a new ECDSA account.
 * 
 * This script helps you:
 * 1. Generate a new ECDSA private key for contract deployment
 * 2. Get the corresponding EVM address
 * 3. You then send HBAR from your ED25519 account to this EVM address
 */

const { ethers } = require('ethers');
const crypto = require('crypto');

console.log('\n╔═══════════════════════════════════════════════════════════════════╗');
console.log('║   Hedera Smart Contract Deployment - Key Setup Helper            ║');
console.log('╚═══════════════════════════════════════════════════════════════════╝\n');

console.log('📌 IMPORTANT: Smart contracts on Hedera require ECDSA keys (EVM format)');
console.log('   Your ED25519 Hedera key cannot be used for contract deployment.\n');

// Generate new ECDSA key
const randomKey = crypto.randomBytes(32);
const privateKey = '0x' + randomKey.toString('hex');
const wallet = new ethers.Wallet(privateKey);

console.log('✅ Generated new ECDSA keypair for smart contract deployment:\n');
console.log('   Private Key:', privateKey);
console.log('   EVM Address:', wallet.address);
console.log('\n📝 Next Steps:\n');
console.log('   1. Copy the Private Key above');
console.log('   2. Add to contracts/.env:');
console.log('      PRIVATE_KEY=' + privateKey);
console.log('\n   3. Send ~10 HBAR from your main Hedera account to:');
console.log('      ' + wallet.address);
console.log('\n   4. You can send HBAR using:');
console.log('      - Hedera Portal: https://portal.hedera.com');
console.log('      - HashPack wallet');
console.log('      - Or Hedera SDK transfer to EVM address\n');
console.log('   5. After funding, run: npx hardhat run scripts/deploy.js --network testnet\n');

console.log('⚠️  SECURITY: Keep this private key SECRET! Never commit to git.\n');
