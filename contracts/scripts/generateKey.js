#!/usr/bin/env node

/**
 * Helper script to generate a random EVM private key
 * Use this if you don't have an existing EVM wallet
 * 
 * Usage: node scripts/generateKey.js
 */

const crypto = require('crypto');

const privateKey = crypto.randomBytes(32).toString('hex');
const privateKeyWithPrefix = '0x' + privateKey;

console.log('\n=== New EVM Private Key Generated ===\n');
console.log('Private Key:', privateKeyWithPrefix);
console.log('\n⚠️  IMPORTANT:');
console.log('1. Keep this private key SECURE and NEVER share it');
console.log('2. Add it to contracts/.env as PRIVATE_KEY');
console.log('3. Fund the corresponding address with testnet HBAR');
console.log('\nTo get the address for this private key:');
console.log('  npx hardhat console --network testnet');
console.log('  > const wallet = new ethers.Wallet("' + privateKeyWithPrefix + '")');
console.log('  > console.log("Address:", wallet.address)');
console.log('\nThen send testnet HBAR to that address from your Hedera account.');
console.log('');
