const express = require('express');
const router = express.Router();
const Joi = require('joi');
const { logger } = require('../utils/logger');

// Validation schemas
const createIntentSchema = Joi.object({
  tokenIn: Joi.string().length(42).pattern(/^0x/).required(),
  tokenOut: Joi.string().length(42).pattern(/^0x/).required(),
  amountIn: Joi.string().pattern(/^\d+$/).required(),
  minAmountOut: Joi.string().pattern(/^\d+$/).required(),
  deadline: Joi.number().integer().min(0).required()
});

const commitQuoteSchema = Joi.object({
  commitHash: Joi.string().length(66).pattern(/^0x/).required()
});

const revealQuoteSchema = Joi.object({
  quoteIndex: Joi.number().integer().min(0).required(),
  amountOut: Joi.string().pattern(/^\d+$/).required(),
  executionData: Joi.string().required(),
  secret: Joi.string().length(66).pattern(/^0x/).required()
});

module.exports = (contracts, hedera) => {
  const router = express.Router();

  // Create intent
  router.post('/intents', async (req, res) => {
    const { error, value } = createIntentSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.message });

    if (!contracts.intentRegistry) {
      return res.status(501).json({ error: 'IntentRegistry not configured' });
    }

    const { tokenIn, tokenOut, amountIn, minAmountOut, deadline } = value;

    try {
      const tx = await contracts.intentRegistry.createIntent(
        tokenIn,
        tokenOut,
        amountIn,
        minAmountOut,
        deadline
      );
      const receipt = await tx.wait();
      
      // Extract intentId from event
      const event = receipt.logs.find(log => log.fragment && log.fragment.name === 'IntentCreated');
      const intentId = event ? event.args[0].toString() : null;

      hedera.submitMessage('INTENT_CREATED', {
        txHash: receipt.hash,
        intentId,
        tokenIn,
        tokenOut,
        amountIn
      });

      res.json({ txHash: receipt.hash, intentId });
    } catch (e) {
      logger.error('createIntent failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Solver commits quote
  router.post('/intents/:id/commit', async (req, res) => {
    const { error, value } = commitQuoteSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.message });

    if (!contracts.intentRegistry) {
      return res.status(501).json({ error: 'IntentRegistry not configured' });
    }

    const intentId = req.params.id;
    const { commitHash } = value;

    try {
      const tx = await contracts.intentRegistry.commitQuote(intentId, commitHash);
      const receipt = await tx.wait();

      hedera.submitMessage('QUOTE_COMMITTED', {
        txHash: receipt.hash,
        intentId,
        commitHash
      });

      res.json({ txHash: receipt.hash });
    } catch (e) {
      logger.error('commitQuote failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Solver reveals quote
  router.post('/intents/:id/reveal', async (req, res) => {
    const { error, value } = revealQuoteSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.message });

    if (!contracts.intentRegistry) {
      return res.status(501).json({ error: 'IntentRegistry not configured' });
    }

    const intentId = req.params.id;
    const { quoteIndex, amountOut, executionData, secret } = value;

    try {
      const tx = await contracts.intentRegistry.revealQuote(
        intentId,
        quoteIndex,
        amountOut,
        executionData,
        secret
      );
      const receipt = await tx.wait();

      hedera.submitMessage('QUOTE_REVEALED', {
        txHash: receipt.hash,
        intentId,
        amountOut
      });

      res.json({ txHash: receipt.hash });
    } catch (e) {
      logger.error('revealQuote failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Settle intent
  router.post('/intents/:id/settle', async (req, res) => {
    const intentId = req.params.id;

    if (!contracts.intentRegistry) {
      return res.status(501).json({ error: 'IntentRegistry not configured' });
    }

    try {
      const tx = await contracts.intentRegistry.settleIntent(intentId);
      const receipt = await tx.wait();

      hedera.submitMessage('INTENT_SETTLED', {
        txHash: receipt.hash,
        intentId
      });

      res.json({ txHash: receipt.hash });
    } catch (e) {
      logger.error('settleIntent failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Get intent details
  router.get('/intents/:id', async (req, res) => {
    if (!contracts.intentRegistry) {
      return res.status(501).json({ error: 'IntentRegistry not configured' });
    }

    try {
      const intent = await contracts.intentRegistry.intents(req.params.id);
      res.json({
        user: intent.user,
        tokenIn: intent.tokenIn,
        tokenOut: intent.tokenOut,
        amountIn: intent.amountIn.toString(),
        minAmountOut: intent.minAmountOut.toString(),
        deadline: intent.deadline.toString(),
        settled: intent.settled,
        cancelled: intent.cancelled
      });
    } catch (e) {
      logger.error('getIntent failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Get quote count
  router.get('/intents/:id/quotes/count', async (req, res) => {
    if (!contracts.intentRegistry) {
      return res.status(501).json({ error: 'IntentRegistry not configured' });
    }

    try {
      const count = await contracts.intentRegistry.getQuoteCount(req.params.id);
      res.json({ count: count.toString() });
    } catch (e) {
      logger.error('getQuoteCount failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  return router;
};
