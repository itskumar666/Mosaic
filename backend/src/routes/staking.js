const express = require('express');
const Joi = require('joi');
const { logger } = require('../utils/logger');

// Validation schemas
const stakeSchema = Joi.object({
  amount: Joi.string().pattern(/^\d+$/).required()
});

module.exports = (contracts, hedera) => {
  const router = express.Router();

  // Stake tokens
  router.post('/stake', async (req, res) => {
    const { error, value } = stakeSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.message });

    if (!contracts.agentStaking) {
      return res.status(501).json({ error: 'AgentStaking not configured' });
    }

    const { amount } = value;

    try {
      const tx = await contracts.agentStaking.stake({ value: amount });
      const receipt = await tx.wait();

      hedera.submitMessage('AGENT_STAKED', {
        txHash: receipt.hash,
        amount
      });

      res.json({ txHash: receipt.hash });
    } catch (e) {
      logger.error('stake failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Unstake tokens
  router.post('/unstake', async (req, res) => {
    if (!contracts.agentStaking) {
      return res.status(501).json({ error: 'AgentStaking not configured' });
    }

    try {
      const tx = await contracts.agentStaking.unstake();
      const receipt = await tx.wait();

      hedera.submitMessage('AGENT_UNSTAKED', {
        txHash: receipt.hash
      });

      res.json({ txHash: receipt.hash });
    } catch (e) {
      logger.error('unstake failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Claim reputation
  router.post('/reputation/claim', async (req, res) => {
    if (!contracts.agentStaking) {
      return res.status(501).json({ error: 'AgentStaking not configured' });
    }

    try {
      const tx = await contracts.agentStaking.claimReputation();
      const receipt = await tx.wait();

      hedera.submitMessage('REPUTATION_CLAIMED', {
        txHash: receipt.hash
      });

      res.json({ txHash: receipt.hash });
    } catch (e) {
      logger.error('claimReputation failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Get stake details
  router.get('/stake/:address', async (req, res) => {
    if (!contracts.agentStaking) {
      return res.status(501).json({ error: 'AgentStaking not configured' });
    }

    try {
      const stake = await contracts.agentStaking.getStake(req.params.address);
      res.json({
        amount: stake.amount.toString(),
        lockedUntil: stake.lockedUntil.toString(),
        reputationEarned: stake.reputationEarned.toString(),
        slashCount: stake.slashCount.toString(),
        active: stake.active
      });
    } catch (e) {
      logger.error('getStake failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Check if staked
  router.get('/stake/:address/status', async (req, res) => {
    if (!contracts.agentStaking) {
      return res.status(501).json({ error: 'AgentStaking not configured' });
    }

    try {
      const isStaked = await contracts.agentStaking.isStaked(req.params.address);
      res.json({ isStaked });
    } catch (e) {
      logger.error('isStaked failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Get reputation balance
  router.get('/reputation/:address', async (req, res) => {
    if (!contracts.reputationToken) {
      return res.status(501).json({ error: 'ReputationToken not configured' });
    }

    try {
      const balance = await contracts.reputationToken.balanceOf(req.params.address);
      res.json({ balance: balance.toString() });
    } catch (e) {
      logger.error('getReputationBalance failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  return router;
};
