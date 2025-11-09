const express = require('express');
const Joi = require('joi');
const { logger } = require('../utils/logger');

// Validation schemas
const createDisputeSchema = Joi.object({
  jobId: Joi.number().integer().min(1).required(),
  client: Joi.string().length(42).pattern(/^0x/).required(),
  agent: Joi.string().length(42).pattern(/^0x/).required(),
  evidence: Joi.string().required(),
  escrowAmount: Joi.string().pattern(/^\d+$/).required()
});

const voteSchema = Joi.object({
  verdict: Joi.number().integer().min(1).max(2).required() // 1=ClientWins, 2=AgentWins
});

module.exports = (contracts, hedera) => {
  const router = express.Router();

  // Create dispute
  router.post('/disputes', async (req, res) => {
    const { error, value } = createDisputeSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.message });

    if (!contracts.disputeResolver) {
      return res.status(501).json({ error: 'DisputeResolver not configured' });
    }

    const { jobId, client, agent, evidence, escrowAmount } = value;

    try {
      const tx = await contracts.disputeResolver.createDispute(
        jobId,
        client,
        agent,
        evidence,
        escrowAmount
      );
      const receipt = await tx.wait();

      // Extract disputeId from event
      const event = receipt.logs.find(log => log.fragment && log.fragment.name === 'DisputeCreated');
      const disputeId = event ? event.args[0].toString() : null;

      hedera.submitMessage('DISPUTE_CREATED', {
        txHash: receipt.hash,
        disputeId,
        jobId,
        client,
        agent
      });

      res.json({ txHash: receipt.hash, disputeId });
    } catch (e) {
      logger.error('createDispute failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Judge votes
  router.post('/disputes/:id/vote', async (req, res) => {
    const { error, value } = voteSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.message });

    if (!contracts.disputeResolver) {
      return res.status(501).json({ error: 'DisputeResolver not configured' });
    }

    const disputeId = req.params.id;
    const { verdict } = value;

    try {
      const tx = await contracts.disputeResolver.vote(disputeId, verdict);
      const receipt = await tx.wait();

      hedera.submitMessage('DISPUTE_VOTE_CAST', {
        txHash: receipt.hash,
        disputeId,
        verdict
      });

      res.json({ txHash: receipt.hash });
    } catch (e) {
      logger.error('vote failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Resolve dispute
  router.post('/disputes/:id/resolve', async (req, res) => {
    if (!contracts.disputeResolver) {
      return res.status(501).json({ error: 'DisputeResolver not configured' });
    }

    const disputeId = req.params.id;

    try {
      const tx = await contracts.disputeResolver.resolveDispute(disputeId);
      const receipt = await tx.wait();

      hedera.submitMessage('DISPUTE_RESOLVED', {
        txHash: receipt.hash,
        disputeId
      });

      res.json({ txHash: receipt.hash });
    } catch (e) {
      logger.error('resolveDispute failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Get dispute details
  router.get('/disputes/:id', async (req, res) => {
    if (!contracts.disputeResolver) {
      return res.status(501).json({ error: 'DisputeResolver not configured' });
    }

    try {
      const dispute = await contracts.disputeResolver.getDispute(req.params.id);
      res.json({
        jobId: dispute.jobId.toString(),
        client: dispute.client,
        agent: dispute.agent,
        status: dispute.status,
        verdict: dispute.verdict,
        yesVotes: dispute.yesVotes.toString(),
        noVotes: dispute.noVotes.toString()
      });
    } catch (e) {
      logger.error('getDispute failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Register as judge
  router.post('/judges/register', async (req, res) => {
    const { amount } = req.body;
    
    if (!contracts.disputeResolver) {
      return res.status(501).json({ error: 'DisputeResolver not configured' });
    }

    try {
      const tx = await contracts.disputeResolver.registerJudge({ value: amount });
      const receipt = await tx.wait();

      hedera.submitMessage('JUDGE_REGISTERED', {
        txHash: receipt.hash,
        amount
      });

      res.json({ txHash: receipt.hash });
    } catch (e) {
      logger.error('registerJudge failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  return router;
};
