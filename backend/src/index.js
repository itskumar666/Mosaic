const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const AgentOrchestrator = require('./agents/AgentOrchestrator');
const HederaService = require('./hedera/HederaService');
const Contracts = require('./hedera/Contracts');
const { logger } = require('./utils/logger');

class HederaAgentMarketplace {
    constructor() {
        this.app = express();
        this.server = createServer(this.app);
        this.io = new Server(this.server, {
            cors: {
                origin: process.env.FRONTEND_URL || "http://localhost:3000",
                methods: ["GET", "POST"]
            }
        });
        
    this.hederaService = new HederaService();
    this.contracts = new Contracts();
    this.agentOrchestrator = new AgentOrchestrator(this.hederaService, this.io);
        
        this.setupMiddleware();
        this.setupRoutes();
        this.setupWebSocket();
    }

    setupMiddleware() {
        this.app.use(helmet());
        this.app.use(cors());
        this.app.use(express.json({ limit: '10mb' }));
        this.app.use(express.urlencoded({ extended: true }));
        
        // Request logging
        this.app.use((req, res, next) => {
            logger.info(`${req.method} ${req.path}`, { 
                ip: req.ip, 
                userAgent: req.get('User-Agent') 
            });
            next();
        });
    }

    setupRoutes() {
        // Health check
        this.app.get('/health', (req, res) => {
            res.json({ 
                status: 'healthy', 
                timestamp: new Date().toISOString(),
                agents: this.agentOrchestrator.getActiveAgentCount()
            });
        });

        // Contracts health
        this.app.get('/health/contracts', async (req, res) => {
            try {
                const provider = this.contracts.provider;
                const blockNumber = provider ? await provider.getBlockNumber() : null;
                res.json({
                    bound: {
                        marketplace: !!this.contracts.marketplace,
                        pber: !!this.contracts.pber,
                        intentRegistry: !!this.contracts.intentRegistry,
                        agentStaking: !!this.contracts.agentStaking,
                        disputeResolver: !!this.contracts.disputeResolver,
                        serviceComposition: !!this.contracts.serviceComposition,
                        reputationToken: !!this.contracts.reputationToken,
                        didRegistry: !!this.contracts.didRegistry
                    },
                    rpc: this.contracts.provider ? 'ok' : 'not-configured',
                    blockNumber
                });
            } catch (e) {
                res.status(500).json({ error: e.message });
            }
        });

        // API routes
    // Lazy-load routers with dependencies
    this.app.use('/api/marketplace', require('./routes/marketplace')(this.contracts, this.hederaService));
    this.app.use('/api/transactions', require('./routes/transactions')());
    this.app.use('/api/intents', require('./routes/intents')(this.contracts, this.hederaService));
    this.app.use('/api/staking', require('./routes/staking')(this.contracts, this.hederaService));
    this.app.use('/api/disputes', require('./routes/disputes')(this.contracts, this.hederaService));

        // 404 handler
        this.app.use((req, res) => {
            res.status(404).json({ error: 'Endpoint not found' });
        });

        // Error handler
        this.app.use((error, req, res, next) => {
            logger.error('API Error:', error);
            res.status(500).json({ 
                error: 'Internal server error',
                message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
            });
        });
    }

    setupWebSocket() {
        this.io.on('connection', (socket) => {
            logger.info(`Client connected: ${socket.id}`);

            socket.on('subscribe_agent_updates', (agentId) => {
                socket.join(`agent_${agentId}`);
                logger.info(`Client ${socket.id} subscribed to agent ${agentId}`);
            });

            socket.on('subscribe_marketplace', () => {
                socket.join('marketplace');
                logger.info(`Client ${socket.id} subscribed to marketplace updates`);
            });

            socket.on('disconnect', () => {
                logger.info(`Client disconnected: ${socket.id}`);
            });
        });
    }

    async start() {
        try {
            // Initialize Hedera connection and contracts
            await this.hederaService.initialize();
            await this.contracts.initialize();
            logger.info('Hedera service initialized');

            // Start agent orchestrator
            await this.agentOrchestrator.initialize();
            logger.info('Agent orchestrator started');

            // Start server
            const port = process.env.PORT || 8000;
            this.server.listen(port, () => {
                logger.info(`🚀 Hedera Agent Marketplace started on port ${port}`);
                logger.info(`📊 Dashboard: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
                logger.info(`🔗 Hedera Network: ${process.env.HEDERA_NETWORK || 'testnet'}`);
            });

        } catch (error) {
            logger.error('Failed to start server:', error);
            process.exit(1);
        }
    }

    async gracefulShutdown() {
        logger.info('Shutting down gracefully...');
        
        // Stop accepting new connections
        this.server.close();
        
        // Stop agent orchestrator
        await this.agentOrchestrator.shutdown();
        
        // Close Hedera connection
        await this.hederaService.close();
        
        logger.info('Shutdown complete');
        process.exit(0);
    }
}

// Handle graceful shutdown
const marketplace = new HederaAgentMarketplace();

process.on('SIGTERM', () => marketplace.gracefulShutdown());
process.on('SIGINT', () => marketplace.gracefulShutdown());

// Start the marketplace
marketplace.start().catch((error) => {
    logger.error('Failed to start marketplace:', error);
    process.exit(1);
});

module.exports = HederaAgentMarketplace;