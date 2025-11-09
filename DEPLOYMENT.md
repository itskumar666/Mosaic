# Deployment Guide - Hedera Agent Marketplace

## Prerequisites

Before deploying, you need:

1. **Hedera Testnet Account**
   - Create at: https://portal.hedera.com
   - Get testnet HBAR from faucet: https://portal.hedera.com/faucet

2. **Account Credentials**
   - Account ID (format: `0.0.xxxxx`)
   - Private Key (DER format, starts with `302e`)
   - You can find these in your Hedera portal account details

## Step 1: Configure Environment

```bash
cd contracts
cp .env.example .env
```

Edit `.env` and add your credentials:

```bash
# Your Hedera testnet account
HEDERA_ACCOUNT_ID=0.0.xxxxx
HEDERA_PRIVATE_KEY=302e020100300506032b657004220420...

# Convert your Hedera private key to EVM format for contract deployment
# You can use: node scripts/convertKey.js
PRIVATE_KEY=0x...

# Network settings (already configured)
HEDERA_NETWORK=testnet
HEDERA_JSON_RPC_URL=https://testnet.hashio.io/api
```

## Step 2: Get Your Private Key for Smart Contract Deployment

**IMPORTANT:** Smart contracts on Hedera are deployed via **JSON-RPC (EVM-compatible)**, which requires an **ECDSA private key** (not ED25519).

### Understanding Hedera Keys:
- **ED25519 (DER format)**: Used for native Hedera transactions (HTS, HCS, etc.)
  - Format: `302e020100300506032b657004220420...` (88 characters)
  - Used by: Hedera SDK, native account operations
  
- **ECDSA (hex format)**: Used for smart contract deployment via JSON-RPC
  - Format: `0x1234567890abcdef...` (66 characters: 0x + 64 hex chars)
  - Used by: Hardhat, ethers.js, MetaMask

### How to Get ECDSA Key:

#### **Option A: Use Hedera Portal (Recommended)**
1. Go to https://portal.hedera.com
2. Login and go to "Accounts"
3. Click **"Create Account"** → Select **"EVM Account"**
4. This gives you an ECDSA keypair compatible with smart contracts
5. Fund it with HBAR (needs ~10 HBAR for deployment)
6. Copy the private key (starts with `0x`)

#### **Option B: Use Existing MetaMask/EVM Wallet**
1. Export private key from MetaMask (Settings → Security → Export Private Key)
2. Add Hedera testnet to MetaMask:
   - Network Name: `Hedera Testnet`
   - RPC URL: `https://testnet.hashio.io/api`
   - Chain ID: `296`
   - Currency: `HBAR`
3. Send HBAR from your main Hedera account to this EVM address
4. Use the exported private key for deployment

#### **Option C: Generate Fresh ECDSA Key**
```bash
cd contracts
node scripts/generateKey.js
```
This generates a new ECDSA private key. Then:
1. Get the address: `npx hardhat console --network testnet` then `new ethers.Wallet("0x...").address`
2. Send ~10 HBAR to this address from your main Hedera account

### Why Two Different Keys?

Your `.env` will have **BOTH** types:

```bash
# For HCS logging (native Hedera operations) - ED25519
HEDERA_ACCOUNT_ID=0.0.12345
HEDERA_PRIVATE_KEY=302e020100300506032b657004220420...

# For smart contract deployment (EVM operations) - ECDSA
PRIVATE_KEY=0x1234567890abcdef...
```

**For this deployment, you only need the ECDSA key (`PRIVATE_KEY`).**

## Step 3: Deploy Contracts

```bash
cd contracts

# Make sure you're in the contracts directory
npx hardhat run scripts/deploy.js --network testnet
```

**Expected output:**
```
Deployer: 0xYourAddress
Balance: 100000000000000000000

=== Deploying Core Contracts ===
✅ ReputationToken: 0x...
✅ DIDRegistry: 0x...
✅ AgentStaking: 0x...
✅ AgentMarketplace: 0x...
✅ DisputeResolver: 0x...
✅ ServiceComposition: 0x...
✅ IntentRegistry: 0x...
✅ BestExecutionRebates: 0x...

=== Deploying DEX Adapters ===
(Skipped if no router addresses provided)

=== Linking Contracts ===
✅ Marketplace authorized to slash
✅ DisputeResolver authorized to slash

=== Environment Variables for Backend ===
REPUTATION_TOKEN_ADDRESS=0x...
DID_REGISTRY_ADDRESS=0x...
AGENT_STAKING_ADDRESS=0x...
MARKETPLACE_ADDRESS=0x...
DISPUTE_RESOLVER_ADDRESS=0x...
SERVICE_COMPOSITION_ADDRESS=0x...
INTENT_REGISTRY_ADDRESS=0x...
PBER_ADDRESS=0x...
```

## Step 4: Save Contract Addresses

Copy all contract addresses from the output. You'll need them for the backend configuration.

## Step 5: Configure Backend

```bash
cd ../backend
cp .env.example .env
```

Edit `backend/.env` and paste the contract addresses:

```bash
# Hedera Configuration
HEDERA_NETWORK=testnet
HEDERA_ACCOUNT_ID=0.0.xxxxx
HEDERA_PRIVATE_KEY=302e...

# JSON-RPC & EVM
HEDERA_JSON_RPC_URL=https://testnet.hashio.io/api
EVM_PRIVATE_KEY=0x...  # Same as PRIVATE_KEY used for deployment

# Contract Addresses (paste from deployment output)
MARKETPLACE_ADDRESS=0x...
PBER_ADDRESS=0x...
INTENT_REGISTRY_ADDRESS=0x...
AGENT_STAKING_ADDRESS=0x...
DISPUTE_RESOLVER_ADDRESS=0x...
SERVICE_COMPOSITION_ADDRESS=0x...
REPUTATION_TOKEN_ADDRESS=0x...
DID_REGISTRY_ADDRESS=0x...

# HCS Topic (leave empty to auto-create)
HCS_TOPIC_ID=

# Mirror Node
MIRROR_NODE_URL=https://testnet.mirrornode.hedera.com/api/v1

# Server
PORT=8000
FRONTEND_URL=http://localhost:3000
LOG_LEVEL=info
```

## Step 6: Start Backend

```bash
cd backend
npm run dev
```

**Expected output:**
```
2025-11-09T... info: HCS Topic created: 0.0.xxxxx
2025-11-09T... info: Hedera service initialized
2025-11-09T... info: Marketplace bound at 0x...
2025-11-09T... info: PBER bound at 0x...
2025-11-09T... info: IntentRegistry bound at 0x...
2025-11-09T... info: AgentStaking bound at 0x...
2025-11-09T... info: DisputeResolver bound at 0x...
2025-11-09T... info: ServiceComposition bound at 0x...
2025-11-09T... info: ReputationToken bound at 0x...
2025-11-09T... info: DIDRegistry bound at 0x...
2025-11-09T... info: AgentOrchestrator initialized (stub)
2025-11-09T... info: Agent orchestrator started
2025-11-09T... info: 🚀 Hedera Agent Marketplace started on port 8000
2025-11-09T... info: 📊 Dashboard: http://localhost:3000
2025-11-09T... info: 🔗 Hedera Network: testnet
```

## Step 7: Verify Deployment

```bash
# Test health endpoint
curl http://localhost:8000/health

# Test contract bindings
curl http://localhost:8000/health/contracts
```

All contracts should show `bound: true`.

## Troubleshooting

### "Insufficient funds"
- Make sure your deployer account has enough testnet HBAR
- Get more from: https://portal.hedera.com/faucet

### "Invalid private key"
- Ensure `PRIVATE_KEY` is in hex format (0x...)
- Ensure it's an ECDSA key, not ED25519

### "Network error"
- Check that JSON-RPC URL is correct: https://testnet.hashio.io/api
- Verify network connectivity

### "Contract deployment failed"
- Check gas limits in hardhat.config.js
- Ensure all dependencies are installed: `npm install`

### "Module not found: dotenv"
```bash
cd contracts
npm install dotenv --save
```

## Optional: Deploy DEX Adapters

If you have DEX router addresses, add them to `.env`:

```bash
SAUCER_ROUTER=0x...  # SaucerSwap router address
HELI_ROUTER=0x...    # HeliSwap router address
PANGOLIN_ROUTER=0x...  # Pangolin router address
```

Then re-run deployment. The script will automatically deploy and authorize the adapters.

## Verification

After deployment, verify on Hedera Explorer:
- Testnet: https://hashscan.io/testnet

Search for your deployer address to see all deployed contracts.

## Next Steps

1. ✅ Contracts deployed
2. ✅ Backend configured and running
3. ⏳ Build frontend or test with API
4. ⏳ Record demo video

**Deployment complete!** 🎉

See `QUICKSTART.md` for API testing examples.
