const { Client, AccountId, PrivateKey, TransferTransaction, Hbar } = require('@hashgraph/sdk');
require('dotenv').config();

async function fundEVMAddress() {
  try {
    // Your ED25519 account credentials from .env.example
    const accountIdStr = process.env.HEDERA_ACCOUNT_ID;
    const privateKeyStr = process.env.HEDERA_PRIVATE_KEY;
    
    if (!accountIdStr || !privateKeyStr) {
      console.error('❌ Missing HEDERA_ACCOUNT_ID or HEDERA_PRIVATE_KEY in .env');
      console.log('\nPlease add to contracts/.env:');
      console.log('HEDERA_ACCOUNT_ID=0.0.xxxxx');
      console.log('HEDERA_PRIVATE_KEY=302e...');
      process.exit(1);
    }

    const accountId = AccountId.fromString(accountIdStr);
    
    // Handle both DER (302e...) and hex (0x...) formats
    let privateKey;
    if (privateKeyStr.startsWith('302')) {
      privateKey = PrivateKey.fromStringDer(privateKeyStr);
    } else {
      privateKey = PrivateKey.fromStringECDSA(privateKeyStr);
    }
    
    // Target EVM address
    const evmAddress = '0x1766A3a2C82EC19d79d68A29271ad54f52548B65';
    
    // Create client
    const client = Client.forTestnet();
    client.setOperator(accountId, privateKey);
    
    console.log(`\n🔄 Transferring 10 HBAR from ${accountId} to ${evmAddress}...\n`);
    
    // Transfer 10 HBAR
    const transaction = await new TransferTransaction()
      .addHbarTransfer(accountId, new Hbar(-10))
      .addHbarTransfer(AccountId.fromEvmAddress(0, 0, evmAddress), new Hbar(10))
      .execute(client);
    
    const receipt = await transaction.getReceipt(client);
    
    console.log('✅ Transfer successful!');
    console.log(`   Transaction ID: ${transaction.transactionId.toString()}`);
    console.log(`   Status: ${receipt.status.toString()}`);
    console.log(`\n💰 EVM address ${evmAddress} now has 10 HBAR`);
    console.log('\n✨ Ready to deploy contracts! Run:');
    console.log('   npx hardhat run scripts/deploy.js --network testnet\n');
    
    client.close();
  } catch (error) {
    console.error('❌ Transfer failed:', error.message);
    if (error.status) {
      console.error(`   Status: ${error.status.toString()}`);
    }
    process.exit(1);
  }
}

fundEVMAddress();
