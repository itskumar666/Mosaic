const request = require('supertest');
const express = require('express');

// Import the router factory
const marketplaceRouterFactory = require('../src/routes/marketplace');

// Helpers to build a test app with injected deps
const buildApp = (contracts, hedera) => {
  const app = express();
  app.use(express.json());
  app.use('/api/marketplace', marketplaceRouterFactory(contracts, hedera));
  // 404 passthrough for tests
  app.use((req, res) => res.status(404).json({ error: 'not found' }));
  return app;
};

const mockTx = (hash = '0xabc') => ({
  wait: jest.fn().mockResolvedValue({ hash })
});

describe('Marketplace Routes', () => {
  let hedera;

  beforeEach(() => {
    hedera = { submitMessage: jest.fn() };
  });

  test('POST /jobs returns 400 on invalid payload', async () => {
    const contracts = { marketplace: {} }; // won't be used due to validation
    const app = buildApp(contracts, hedera);

    const res = await request(app)
      .post('/api/marketplace/jobs')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('POST /jobs returns 501 when marketplace not configured', async () => {
    const contracts = { marketplace: null };
    const app = buildApp(contracts, hedera);

    const payload = {
      fundingToken: '0x0000000000000000000000000000000000000000',
      amount: '1000',
      deadline: Math.floor(Date.now() / 1000) + 3600,
      serviceURI: 'https://example.com/service'
    };

    const res = await request(app).post('/api/marketplace/jobs').send(payload);

    expect(res.status).toBe(501);
    expect(res.body.error).toMatch(/not configured/i);
  });

  test('POST /jobs creates a job and submits HCS message', async () => {
    const contracts = {
      marketplace: {
        createJob: jest.fn().mockResolvedValue(mockTx('0xjob'))
      }
    };
    const app = buildApp(contracts, hedera);

    const payload = {
      fundingToken: '0x0000000000000000000000000000000000000000',
      amount: '1000',
      deadline: Math.floor(Date.now() / 1000) + 3600,
      serviceURI: 'https://example.com/service'
    };

    const res = await request(app).post('/api/marketplace/jobs').send(payload);

    expect(res.status).toBe(200);
    expect(res.body.txHash).toBe('0xjob');
    expect(contracts.marketplace.createJob).toHaveBeenCalled();
    expect(hedera.submitMessage).toHaveBeenCalledWith(
      'JOB_CREATED',
      expect.objectContaining({ txHash: '0xjob', fundingToken: payload.fundingToken, amount: payload.amount })
    );
  });

  test('POST /jobs/:id/deliver works and logs to HCS', async () => {
    const contracts = {
      marketplace: {
        deliver: jest.fn().mockResolvedValue(mockTx('0xdeliv'))
      }
    };
    const app = buildApp(contracts, hedera);

    const res = await request(app)
      .post('/api/marketplace/jobs/1/deliver')
      .send({ resultHash: 'deadbeef'.repeat(4) });

    expect(res.status).toBe(200);
    expect(res.body.txHash).toBe('0xdeliv');
    expect(hedera.submitMessage).toHaveBeenCalledWith(
      'JOB_DELIVERED',
      expect.objectContaining({ jobId: '1', resultHash: expect.any(String), txHash: '0xdeliv' })
    );
  });

  test('POST /jobs/:id/approve works (no swap) and logs to HCS', async () => {
    const contracts = {
      marketplace: {
        approveAndPay: jest.fn().mockResolvedValue(mockTx('0xappr'))
      }
    };
    const app = buildApp(contracts, hedera);

    const res = await request(app).post('/api/marketplace/jobs/1/approve');

    expect(res.status).toBe(200);
    expect(res.body.txHash).toBe('0xappr');
    expect(hedera.submitMessage).toHaveBeenCalledWith(
      'JOB_APPROVED',
      expect.objectContaining({ jobId: '1', txHash: '0xappr' })
    );
  });
});
