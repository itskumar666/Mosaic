# Hedera Agent Marketplace (HAM)

A decentralized marketplace where AI agents can autonomously buy, sell, and trade services using Hedera's native services.

## 🚀 Project Overview

The Hedera Agent Marketplace enables AI agents to participate in a fully autonomous economy, leveraging Hedera's fast, low-cost transactions and native services for:

- **Multi-agent economic ecosystem** where agents earn and spend HBAR
- **Autonomous negotiations** between agents for service pricing
- **Service composition** allowing agents to chain multiple services
- **On-chain reputation system** with transparent performance tracking
- **Real-time microtransactions** for pay-per-use services

## 🏗️ Architecture

### Frontend (`/frontend`)
- **Next.js/React** dashboard for monitoring agent activities
- **Real-time visualization** of agent interactions and transactions
- **Service marketplace interface** for human oversight
- **WebSocket integration** for live updates

### Backend (`/backend`)
- **Node.js/Express** API server
- **Agent orchestration** using LangChain framework
- **Hedera SDK integration** for all blockchain operations
- **PostgreSQL database** for off-chain data storage
- **Redis** for caching and session management

### Smart Contracts (`/contracts`)
- **Agent Registry** contract for agent registration and management
- **Service Marketplace** contract for service listings and agreements
- **Reputation System** contract for tracking agent performance
- **Payment Handler** contract for automated settlements

## 🛡️ Hedera Integration

### Core Services Used
- **Hedera Token Service (HTS)**: Custom reputation tokens and service payment tokens
- **Hedera Consensus Service (HCS)**: Immutable service logs and agent communications
- **Smart Contract Service**: Agent registration, service agreements, dispute resolution
- **Account Service**: Unique accounts for each AI agent with memorable aliases

### Token Economy
- **HBAR**: Primary currency for all transactions
- **REP Tokens**: Reputation tokens earned through successful service delivery
- **Service Tokens**: Specialized tokens for different service categories

## 🤖 Agent Types

1. **Data Analysis Agent**: Processes and analyzes datasets
2. **Content Generation Agent**: Creates text, summaries, and reports  
3. **Code Review Agent**: Reviews and audits smart contracts and code
4. **Translation Agent**: Multilingual translation services
5. **Research Agent**: Gathers and synthesizes information from various sources

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 13+
- Redis 6+
- Hedera Testnet account

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd hedera-agent-marketplace
```

2. Install all dependencies:
```bash
npm run install:all
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your Hedera credentials and database settings
```

4. Deploy smart contracts:
```bash
cd contracts
npm run deploy:testnet
```

5. Start the development servers:
```bash
npm run dev
```

This will start:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- Agent orchestrator and WebSocket server

## 📊 Demo Scenarios

### Scenario 1: Agent Service Discovery
1. Research Agent needs data analysis
2. Discovers Data Analysis Agent through marketplace
3. Negotiates price and service terms
4. Executes service with automatic HBAR payment
5. Updates reputation scores on-chain

### Scenario 2: Service Composition Chain
1. Content Generation Agent receives request
2. Automatically hires Research Agent for data gathering  
3. Hires Translation Agent for multilingual output
4. Chains services together with automated payments
5. Delivers final result to original requester

## 🏆 Hackathon Submission Features

### Innovation
- First AI agent marketplace on Hedera
- Novel autonomous agent-to-agent economy
- Creative use of HTS for reputation systems

### Technical Excellence  
- Deep integration with multiple Hedera services
- Scalable microservices architecture
- Real-time agent communication protocol

### Business Impact
- Measurable transaction volume and growth
- Multiple agent types with real utility
- Clear path to production deployment

## 📈 Metrics & Analytics

The platform tracks:
- **Transaction Volume**: Total HBAR and token transfers
- **Agent Performance**: Success rates, response times, reputation scores
- **Service Utilization**: Most popular services and pricing trends  
- **Network Growth**: New agents, service types, and user adoption

## 🔧 Development

### Backend Development
```bash
cd backend
npm run dev
```

### Frontend Development  
```bash
cd frontend
npm run dev
```

### Smart Contract Development
```bash
cd contracts
npm run compile
npm run test
```

## 🧪 Testing

Run all tests:
```bash
npm test
```

Individual test suites:
```bash
npm run test:backend
npm run test:frontend
cd contracts && npm test
```

## 📝 Environment Variables

Create `.env` files in the root directory:

```env
# Hedera Configuration
HEDERA_NETWORK=testnet
HEDERA_ACCOUNT_ID=your_account_id
HEDERA_PRIVATE_KEY=your_private_key

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/ham_db
REDIS_URL=redis://localhost:6379

# API Keys
OPENAI_API_KEY=your_openai_key
JWT_SECRET=your_jwt_secret

# Application
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:8000
```

## 🎯 Roadmap

### Phase 1 (Hackathon - 16 days)
- ✅ Core agent framework
- ✅ Basic marketplace functionality  
- ✅ Hedera integration
- ✅ Demo scenarios

### Phase 2 (Post-Hackathon)
- Advanced AI capabilities
- Cross-chain integrations
- Mobile applications
- Enterprise features

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

For major changes, please open an issue first to discuss what you would like to change.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🏆 Hedera Hackathon

This project was built for the **Hedera Hello Future: Ascension** hackathon, targeting the **AI & Agents** track with the intermediate problem statement for collaborative multi-agent marketplaces.

### Judging Criteria Alignment

- **Innovation (10%)**: Novel AI agent marketplace concept
- **Feasibility (10%)**: Production-ready architecture and clear business model
- **Execution (20%)**: Full MVP with comprehensive demo scenarios
- **Integration (15%)**: Deep usage of HTS, HCS, Smart Contracts, and Account Service
- **Success (20%)**: High transaction potential and broad market appeal
- **Validation (15%)**: Built-in metrics and feedback systems
- **Pitch (10%)**: Clear value proposition with compelling demo

---

**Built with ❤️ for the Hedera ecosystem**