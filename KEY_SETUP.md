# ✅ Smart Contract Deployment on Hedera - Key Setup

## 🔑 Understanding Hedera Keys

Hedera supports **TWO types of accounts** with different key types:

### 1. **Native Hedera Account** (ED25519)
- **Key Format**: DER encoded, starts with `302e` or `302a`
- **Example**: `302a300506032b6570032100ff8a42b9...`
- **Used For**: 
  - Native Hedera operations (HTS, HCS, HSS)
  - Account transfers
  - Topic messages
- **Cannot** deploy smart contracts directly

### 2. **EVM Account** (ECDSA)
- **Key Format**: Hex encoded, starts with `0x` + 64 hex chars
- **Example**: `0xe3a7aa10fdee6875c4334852c06586e1...`
- **Used For**:
  - Smart contract deployment via JSON-RPC
  - Contract interactions
  - EVM-compatible operations
- **This is what you need for deployment**

## 🚀 Your Generated Deployment Key

```
Private Key: 0xe3a7aa10fdee6875c4334852c06586e11e0e9acd656aede78d66156e408e5b36
EVM Address: 0x1766A3a2C82EC19d79d68A29271ad54f52548B65
```

## 📋 Deployment Steps

### **Step 1: Update contracts/.env**

```bash
cd contracts
nano .env  # or any text editor
```

Add:
```bash
# ECDSA key for smart contract deployment (EVM format)
PRIVATE_KEY=0xe3a7aa10fdee6875c4334852c06586e11e0e9acd656aede78d66156e408e5b36

# Network configuration
HEDERA_NETWORK=testnet
HEDERA_JSON_RPC_URL=https://testnet.hashio.io/api
```

### **Step 2: Fund Your EVM Address**

You need to send **~10 HBAR** to: `0x1766A3a2C82EC19d79d68A29271ad54f52548B65`

#### Option A: Using Hedera Portal
1. Go to https://portal.hedera.com
2. Login with your ED25519 account
3. Click "Transfer"
4. Send to: `0x1766A3a2C82EC19d79d68A29271ad54f52548B65`
5. Amount: 10 HBAR

#### Option B: Using HashPack Wallet
1. Open HashPack
2. Send → Enter EVM address: `0x1766A3a2C82EC19d79d68A29271ad54f52548B65`
3. Amount: 10 HBAR

#### Option C: Using Hedera SDK (Node.js)
```javascript
const { Client, TransferTransaction, Hbar } = require("@hashgraph/sdk");

const client = Client.forTestnet().setOperator(
  "0.0.YOUR_ACCOUNT",
  "YOUR_ED25519_PRIVATE_KEY"
);

await new TransferTransaction()
  .addHbarTransfer("0.0.YOUR_ACCOUNT", new Hbar(-10))
  .addHbarTransfer("0x1766A3a2C82EC19d79d68A29271ad54f52548B65", new Hbar(10))
  .execute(client);
```

### **Step 3: Verify Balance (Optional)**

```bash
# Check balance using Hedera Mirror Node
curl "https://testnet.mirrornode.hedera.com/api/v1/accounts/0x1766A3a2C82EC19d79d68A29271ad54f52548B65"
```

Or visit: https://hashscan.io/testnet/account/0x1766A3a2C82EC19d79d68A29271ad54f52548B65

### **Step 4: Deploy Contracts**

```bash
cd contracts
npx hardhat run scripts/deploy.js --network testnet
```

This will deploy all 8 contracts:
- ✅ ReputationToken
- ✅ DIDRegistry  
- ✅ AgentStaking
- ✅ AgentMarketplace
- ✅ DisputeResolver
- ✅ ServiceComposition
- ✅ IntentRegistry
- ✅ BestExecutionRebates

### **Step 5: Save Contract Addresses**

The deployment script will output all addresses. **Copy them!** You'll need them for the backend.

## ❓ FAQ

**Q: Why can't I use my ED25519 key directly?**  
A: Smart contracts on Hedera are deployed via EVM-compatible JSON-RPC, which requires ECDSA keys. ED25519 and ECDSA are different cryptographic algorithms and cannot be converted between each other.

**Q: Is this account permanent?**  
A: Yes! This is a real Hedera account. You can use it for all contract deployments and interactions.

**Q: Can I use the same key for mainnet?**  
A: Yes, but **generate a fresh key for mainnet** and fund it properly. Never reuse testnet keys on mainnet.

**Q: What about the backend HCS operations?**  
A: The backend can use your ED25519 key for HCS logging. That's separate from contract deployment:

```bash
# backend/.env
HEDERA_ACCOUNT_ID=0.0.YOUR_ACCOUNT  # ED25519 account
HEDERA_PRIVATE_KEY=302e...           # ED25519 key
EVM_PRIVATE_KEY=0xe3a7aa10...       # ECDSA key (for contract calls)
```

**Q: How do I get more testnet HBAR?**  
A: Visit https://portal.hedera.com/faucet or ask in Hedera Discord.

## 🔒 Security Reminders

- ⚠️ **Never commit private keys to git**
- ✅ Keep `.env` in `.gitignore`
- ✅ Use different keys for testnet vs mainnet
- ✅ Store mainnet keys in secure key management (Vault, AWS KMS, etc.)

## ✅ You're Ready!

Once you've:
1. ✅ Updated contracts/.env with PRIVATE_KEY
2. ✅ Funded the EVM address with 10 HBAR
3. ✅ Run `npx hardhat run scripts/deploy.js --network testnet`

Your contracts will be live on Hedera! 🎉
