const express = require('express');
const axios = require('axios');
const router = express.Router();

module.exports = () => {
  // Mirror Node tx lookup
  router.get('/tx/:hash', async (req, res) => {
    try {
      const base = process.env.MIRROR_NODE_URL || 'https://testnet.mirrornode.hedera.com/api/v1';
      const { hash } = req.params;
      const r = await axios.get(`${base}/transactions/${hash}`);
      res.json(r.data);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  return router;
};
