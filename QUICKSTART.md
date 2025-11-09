# Quick Start Guide - Hedera Agent Marketplace

## Prerequisites Checklist

- [ ] Node.js 18+ installed
- [ ] Hedera testnet account created ([portal.hedera.com](https://portal.hedera.com))
- [ ] Testnet HBAR balance (use faucet)
- [ ] Git installed

## Step 1: Clone & Install (5 minutes)

```bash
# Clone repository
git clone <your-repo-url>
cd HederaAsce

# Install all dependencies
npm run install:all
# Or manually:
npm install
cd contracts && npm install && cd ..
cd backend && npm install && cd ..
```

## Step 2: Deploy Contracts (10 minutes)

```bash
cd contracts

# Create .env file
cp .env.example .env

# Edit .env and add:
# HEDERA_ACCOUNT_ID=0.0.xxxxx
# HEDERA_PRIVATE_KEY=302e...
# HEDERA_NETWORK=testnet

# Optional: Add DEX router addresses for adapters
# SAUCER_ROUTER=0x...
# HELI_ROUTER=0x...
# PANGOLIN_ROUTER=0x...

# Deploy all contracts
npx hardhat run scripts/deploy.js --network testnet

# ✅ Save all contract addresses from output!
```

**Expected Output:**
```
✅ ReputationToken: 0xabc...
✅ DIDRegistry: 0xdef...
✅ AgentStaking: 0xghi...
✅ AgentMarketplace: 0xjkl...
✅ DisputeResolver: 0xmno...
✅ ServiceComposition: 0xpqr...
✅ IntentRegistry: 0xstu...
✅ BestExecutionRebates: 0xvwx...
```

## Step 3: Configure Backend (5 minutes)

```bash
cd ../backend

# Create .env file
cp .env.example .env

# Edit .env and paste contract addresses:
```

```bash
# Hedera Network
HEDERA_NETWORK=testnet
HEDERA_ACCOUNT_ID=0.0.xxxxx
HEDERA_PRIVATE_KEY=302e...

# JSON-RPC & EVM
HEDERA_JSON_RPC_URL=https://testnet.hashio.io/api
EVM_PRIVATE_KEY=0x... # Private key for signing contract txs

# Contract Addresses (from deploy script)
MARKETPLACE_ADDRESS=0x...
PBER_ADDRESS=0x...
INTENT_REGISTRY_ADDRESS=0x...
AGENT_STAKING_ADDRESS=0x...
DISPUTE_RESOLVER_ADDRESS=0x...
SERVICE_COMPOSITION_ADDRESS=0x...
REPUTATION_TOKEN_ADDRESS=0x...
DID_REGISTRY_ADDRESS=0x...

# Optional
HCS_TOPIC_ID=          # Leave empty to auto-create
MIRROR_NODE_URL=https://testnet.mirrornode.hedera.com/api/v1
PORT=8000
LOG_LEVEL=info
```

## Step 4: Start Backend (2 minutes)

```bash
# From backend/ directory
npm run dev

# ✅ Should see:
# 🚀 Hedera Agent Marketplace started on port 8000
# 📊 Dashboard: http://localhost:3000
# 🔗 Hedera Network: testnet
```

## Step 5: Verify Deployment (1 minute)

```bash
# Test health endpoints
curl http://localhost:8000/health

# Should return:
# {"status":"healthy","timestamp":"...","agents":0}

curl http://localhost:8000/health/contracts

# Should show all contracts bound:
# {
#   "bound": {
#     "marketplace": true,
#     "pber": true,
#     "intentRegistry": true,
#     "agentStaking": true,
#     "disputeResolver": true,
#     "serviceComposition": true,
#     "reputationToken": true,
#     "didRegistry": true
#   },
#   "rpc": "ok",
#   "blockNumber": 27312345
# }
```

## Step 6: Run Tests (Optional, 2 minutes)

```bash
# Backend tests
cd backend
npm test

# Should see:
# PASS  test/marketplace.test.js
#   ✓ POST /jobs returns 400 on invalid payload
#   ✓ POST /jobs returns 501 when marketplace not configured
#   ✓ POST /jobs creates a job and submits HCS message
#   ✓ POST /jobs/:id/deliver works and logs to HCS
#   ✓ POST /jobs/:id/approve works (no swap) and logs to HCS
# 
# Test Suites: 1 passed, 1 total
# Tests:       5 passed, 5 total

# Contract tests
cd ../contracts
npx hardhat test

# Should see:
#   BestExecutionRebates
#     ✓ pays rebate when execution is worse than best quote
#     ✓ does not pay rebate when execution matches best quote
# 
#   2 passing (701ms)
```

## 🎯 Quick Demo Scenarios

### Scenario 1: Create a Basic Job

```bash
curl -X POST http://localhost:8000/api/marketplace/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "fundingToken": "0x0000000000000000000000000000000000000000",
    "amount": "1000000000",
    "deadline": 1731234567,
    "serviceURI": "https://example.com/translation-job"
  }'

# Response:
# {"txHash":"0x...","jobId":null}
```

### Scenario 2: Create an Intent

```bash
curl -X POST http://localhost:8000/api/intents \
  -H "Content-Type: application/json" \
  -d '{
    "tokenIn": "0x0000000000000000000000000000000000000000",
    "tokenOut": "0x0000000000000000000000000000000000000001",
    "amountIn": "1000000",
    "minAmountOut": "950000",
    "deadline": 1731234567
  }'

# Response:
# {"txHash":"0x...","intentId":"1"}
```

### Scenario 3: Stake as Agent

```bash
curl -X POST http://localhost:8000/api/staking/stake \
  -H "Content-Type: application/json" \
  -d '{
    "amount": "100000000000000000000"
  }'

# Response:
# {"txHash":"0x..."}
```

### Scenario 4: Check Contract Status

```bash
# Get intent details
curl http://localhost:8000/api/intents/1

# Get stake details
curl http://localhost:8000/api/staking/stake/0xYourAddress

# Get reputation balance
curl http://localhost:8000/api/staking/reputation/0xYourAddress
```

## 📊 Available API Endpoints

### Marketplace
- `POST /api/marketplace/jobs` - Create job
- `POST /api/marketplace/jobs/:id/deliver` - Deliver result
- `POST /api/marketplace/jobs/:id/approve` - Approve & pay

### Intents
- `POST /api/intents` - Create intent
- `POST /api/intents/:id/commit` - Commit quote (solver)
- `POST /api/intents/:id/reveal` - Reveal quote (solver)
- `POST /api/intents/:id/settle` - Settle intent
- `GET /api/intents/:id` - Get intent details
- `GET /api/intents/:id/quotes/count` - Get quote count

### Staking
- `POST /api/staking/stake` - Stake tokens
- `POST /api/staking/unstake` - Unstake tokens
- `POST /api/staking/reputation/claim` - Claim reputation
- `GET /api/staking/stake/:address` - Get stake details
- `GET /api/staking/stake/:address/status` - Check if staked
- `GET /api/staking/reputation/:address` - Get reputation balance

### Disputes
- `POST /api/disputes` - Create dispute
- `POST /api/disputes/:id/vote` - Judge votes
- `POST /api/disputes/:id/resolve` - Resolve dispute
- `GET /api/disputes/:id` - Get dispute details
- `POST /api/judges/register` - Register as judge

### Transactions
- `GET /api/transactions/:hash` - Get transaction details from Mirror Node

### Health
- `GET /health` - Server health
- `GET /health/contracts` - Contract binding status

## 🐛 Troubleshooting

### "Missing Hedera operator credentials"
**Solution:** Add `HEDERA_ACCOUNT_ID` and `HEDERA_PRIVATE_KEY` to `backend/.env`

### "No EVM_PRIVATE_KEY set"
**Solution:** Add `EVM_PRIVATE_KEY` to `backend/.env` (used for signing contract transactions)

### "Marketplace contract not configured"
**Solution:** Deploy contracts first, then add `MARKETPLACE_ADDRESS` to `backend/.env`

### Compilation errors
```bash
cd contracts
rm -rf cache/ artifacts/
npx hardhat clean
npx hardhat compile
```

### Backend won't start
```bash
cd backend
rm -rf node_modules/
npm install
npm run dev
```

## 📚 Next Steps

1. **Deploy to Mainnet** - Change `HEDERA_NETWORK=mainnet` and redeploy
2. **Build Frontend** - Create Next.js UI for job board, intents, staking
3. **Add AI Agents** - Integrate LangChain agents to autonomously respond to jobs
4. **Monitor HCS** - View immutable logs on Hedera Mirror Node
5. **Scale** - Add more DEX adapters, implement service composition UI

## 🆘 Need Help?

- **Contracts Issue:** Check `contracts/hardhat.config.js`
- **Backend Issue:** Check `backend/src/index.js` logs
- **Hedera Issue:** Visit [docs.hedera.com](https://docs.hedera.com)
- **General:** See `ADVANCED_FEATURES.md` for architecture details

## ✅ Success Criteria

You're ready for the demo when:
- [ ] All contracts deployed to testnet
- [ ] Backend starts without errors
- [ ] `/health/contracts` shows all contracts bound
- [ ] Can create jobs via API
- [ ] Can create intents via API
- [ ] HCS topic auto-created and logging
- [ ] Tests passing (optional but recommended)

**Estimated Setup Time:** 25-30 minutes total

Good luck with the hackathon! 🚀
