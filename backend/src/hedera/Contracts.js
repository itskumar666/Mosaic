const { ethers } = require('ethers');
const path = require('path');
const fs = require('fs');
const { logger } = require('../utils/logger');

function loadAbi(relativePath) {
  const p = path.resolve(__dirname, relativePath);
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8')).abi;
  } catch (e) {
    logger.warn(`ABI load failed for ${relativePath}: ${e.message}`);
    return null;
  }
}

class Contracts {
  constructor() {
    this.provider = null;
    this.wallet = null;
    this.marketplace = null;
    this.pber = null;
    this.intentRegistry = null;
    this.agentStaking = null;
    this.disputeResolver = null;
    this.serviceComposition = null;
    this.reputationToken = null;
    this.didRegistry = null;
  }

  async initialize() {
    const rpc = process.env.HEDERA_JSON_RPC_URL || 'https://testnet.hashio.io/api';
    this.provider = new ethers.JsonRpcProvider(rpc);
    const pk = process.env.EVM_PRIVATE_KEY || process.env.PRIVATE_KEY;
    if (!pk) {
      logger.warn('No EVM_PRIVATE_KEY set; contract tx endpoints will be disabled');
      return;
    }
    this.wallet = new ethers.Wallet(pk, this.provider);

    const marketplaceAddr = process.env.MARKETPLACE_ADDRESS;
    const pberAddr = process.env.PBER_ADDRESS;
    const intentAddr = process.env.INTENT_REGISTRY_ADDRESS;
    const stakingAddr = process.env.AGENT_STAKING_ADDRESS;
    const disputeAddr = process.env.DISPUTE_RESOLVER_ADDRESS;
    const compositionAddr = process.env.SERVICE_COMPOSITION_ADDRESS;
    const repAddr = process.env.REPUTATION_TOKEN_ADDRESS;
    const didAddr = process.env.DID_REGISTRY_ADDRESS;

    // Load ABIs from contracts artifacts
  const marketAbi = loadAbi('../../../contracts/artifacts/contracts/AgentMarketplace.sol/AgentMarketplace.json');
  const pberAbi = loadAbi('../../../contracts/artifacts/contracts/PBER/BestExecutionRebates.sol/BestExecutionRebates.json');
  const intentAbi = loadAbi('../../../contracts/artifacts/contracts/IntentRegistry.sol/IntentRegistry.json');
  const stakingAbi = loadAbi('../../../contracts/artifacts/contracts/AgentStaking.sol/AgentStaking.json');
  const disputeAbi = loadAbi('../../../contracts/artifacts/contracts/DisputeResolver.sol/DisputeResolver.json');
  const compositionAbi = loadAbi('../../../contracts/artifacts/contracts/ServiceComposition.sol/ServiceComposition.json');
  const repAbi = loadAbi('../../../contracts/artifacts/contracts/ReputationToken.sol/ReputationToken.json');
  const didAbi = loadAbi('../../../contracts/artifacts/contracts/DIDRegistry.sol/DIDRegistry.json');

    if (marketplaceAddr && marketAbi) {
      this.marketplace = new ethers.Contract(marketplaceAddr, marketAbi, this.wallet);
      logger.info(`Marketplace bound at ${marketplaceAddr}`);
    } else if (marketplaceAddr && !marketAbi) {
      logger.warn('Marketplace address provided but ABI missing');
    }
    if (pberAddr && pberAbi) {
      this.pber = new ethers.Contract(pberAddr, pberAbi, this.wallet);
      logger.info(`PBER bound at ${pberAddr}`);
    } else if (pberAddr && !pberAbi) {
      logger.warn('PBER address provided but ABI missing');
    }
    if (intentAddr && intentAbi) {
      this.intentRegistry = new ethers.Contract(intentAddr, intentAbi, this.wallet);
      logger.info(`IntentRegistry bound at ${intentAddr}`);
    }
    if (stakingAddr && stakingAbi) {
      this.agentStaking = new ethers.Contract(stakingAddr, stakingAbi, this.wallet);
      logger.info(`AgentStaking bound at ${stakingAddr}`);
    }
    if (disputeAddr && disputeAbi) {
      this.disputeResolver = new ethers.Contract(disputeAddr, disputeAbi, this.wallet);
      logger.info(`DisputeResolver bound at ${disputeAddr}`);
    }
    if (compositionAddr && compositionAbi) {
      this.serviceComposition = new ethers.Contract(compositionAddr, compositionAbi, this.wallet);
      logger.info(`ServiceComposition bound at ${compositionAddr}`);
    }
    if (repAddr && repAbi) {
      this.reputationToken = new ethers.Contract(repAddr, repAbi, this.wallet);
      logger.info(`ReputationToken bound at ${repAddr}`);
    }
    if (didAddr && didAbi) {
      this.didRegistry = new ethers.Contract(didAddr, didAbi, this.wallet);
      logger.info(`DIDRegistry bound at ${didAddr}`);
    }
  }
}

module.exports = Contracts;
