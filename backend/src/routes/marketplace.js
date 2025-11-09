const express = require('express');
const { logger } = require('../utils/logger');

const Joi = require('joi');

// Schemas
const createJobSchema = Joi.object({
  fundingToken: Joi.string().length(42).pattern(/^0x/).required(),
  amount: Joi.string().pattern(/^\d+$/).required(), // ethers v6 BigInt as string
  deadline: Joi.number().integer().min(0).required(),
  serviceURI: Joi.string().uri().required()
});

const deliverSchema = Joi.object({
  resultHash: Joi.string().hex().min(32).required()
});

module.exports = (contracts, hedera) => {
  const router = express.Router(); // ensure a fresh router per invocation
  // Create job
  router.post('/jobs', async (req, res) => {
    const { error, value } = createJobSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.message });
    const { fundingToken, amount, deadline, serviceURI } = value;
    if (!contracts.marketplace) return res.status(501).json({ error: 'Marketplace contract not configured' });
    try {
      const tx = await contracts.marketplace.createJob(fundingToken, amount, deadline, serviceURI);
      const receipt = await tx.wait();
      hedera.submitMessage('JOB_CREATED', { txHash: receipt.hash, fundingToken, amount });
      res.json({ txHash: receipt.hash });
    } catch (e) {
      logger.error('createJob failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Deliver result
  router.post('/jobs/:id/deliver', async (req, res) => {
    const { error, value } = deliverSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.message });
    const { resultHash } = value;
    const jobId = req.params.id;
    if (!contracts.marketplace) return res.status(501).json({ error: 'Marketplace contract not configured' });
    try {
      const tx = await contracts.marketplace.deliver(jobId, resultHash);
      const receipt = await tx.wait();
      hedera.submitMessage('JOB_DELIVERED', { jobId, resultHash, txHash: receipt.hash });
      res.json({ txHash: receipt.hash });
    } catch (e) {
      logger.error('deliver failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  // Approve & pay (no swap path for MVP)
  router.post('/jobs/:id/approve', async (req, res) => {
    const jobId = req.params.id;
    if (!contracts.marketplace) return res.status(501).json({ error: 'Marketplace contract not configured' });
    try {
      const adapter = '0x0000000000000000000000000000000000000000'; // no swap
      const path = [];
      const tx = await contracts.marketplace.approveAndPay(jobId, adapter, path, 0);
      const receipt = await tx.wait();
      hedera.submitMessage('JOB_APPROVED', { jobId, txHash: receipt.hash });
      res.json({ txHash: receipt.hash });
    } catch (e) {
      logger.error('approve failed', e);
      res.status(500).json({ error: e.message });
    }
  });

  return router;
};
