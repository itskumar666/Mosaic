const { Client, TopicCreateTransaction, TopicMessageSubmitTransaction } = require('@hashgraph/sdk');
const { logger } = require('../utils/logger');

// Simple exponential backoff utility
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const SCHEMA_VERSION = 1;

class HederaService {
  constructor() {
    this.client = null;
    this.topicId = process.env.HCS_TOPIC_ID || null;
  }

  async initialize() {
    const network = process.env.HEDERA_NETWORK || 'testnet';
    const accountId = process.env.HEDERA_ACCOUNT_ID;
    const privateKey = process.env.HEDERA_PRIVATE_KEY;
    if (!accountId || !privateKey) {
      logger.warn('Missing Hedera operator credentials; HCS logging disabled');
      return;
    }
    this.client = Client.forName(network).setOperator(accountId, privateKey);

    if (!this.topicId) {
      const tx = await new TopicCreateTransaction().execute(this.client);
      const receipt = await tx.getReceipt(this.client);
      this.topicId = receipt.topicId.toString();
      logger.info(`Created HCS Topic: ${this.topicId}`);
    } else {
      logger.info(`Using existing HCS Topic: ${this.topicId}`);
    }
  }

  async submitMessage(type, payload) {
    if (!this.client || !this.topicId) return;
    // Structured schema with versioning
    const envelope = {
      v: SCHEMA_VERSION,
      type,
      ts: Date.now(),
      payload
    };
    const message = JSON.stringify(envelope);

    const maxAttempts = 3;
    let attempt = 0;
    let lastError = null;
    while (attempt < maxAttempts) {
      try {
        await new TopicMessageSubmitTransaction({ topicId: this.topicId, message }).execute(this.client);
        logger.info(`HCS message submitted: ${type} (attempt ${attempt + 1})`);
        return true;
      } catch (e) {
        lastError = e;
        attempt++;
        const backoff = Math.min(1000 * 2 ** (attempt - 1), 5000);
        logger.warn(`HCS submit failed (attempt ${attempt}): ${e.message}. Retrying in ${backoff}ms`);
        await sleep(backoff);
      }
    }
    logger.error('Failed HCS submit after retries', lastError);
    return false;
  }

  async close() {
    try {
      if (this.client && typeof this.client.close === 'function') {
        this.client.close();
      }
    } catch (e) {
      logger.warn('Error closing Hedera client', e);
    } finally {
      this.client = null;
    }
  }
}

module.exports = HederaService;
