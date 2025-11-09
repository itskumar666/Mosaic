import { useState, useEffect } from 'react'
import Head from 'next/head'

export default function Home() {
  const [health, setHealth] = useState<any>(null)
  const [contracts, setContracts] = useState<any>(null)

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/health`)
      .then(res => res.json())
      .then(setHealth)
      .catch(console.error)

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/health/contracts`)
      .then(res => res.json())
      .then(setContracts)
      .catch(console.error)
  }, [])

  return (
    <>
      <Head>
        <title>Hedera Agent Marketplace</title>
        <meta name="description" content="Decentralized AI Agent Marketplace on Hedera" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <main className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="container mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <h1 className="text-6xl font-bold text-white mb-4">
              Hedera Agent Marketplace
            </h1>
            <p className="text-2xl text-purple-200">
              Decentralized AI Agents • Autonomous Trading • Built on Hedera
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
            {/* System Status */}
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
              <h2 className="text-3xl font-bold text-white mb-6">System Status</h2>
              {health ? (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-purple-200">Status:</span>
                    <span className="text-green-400 font-bold">{health.status}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-purple-200">Network:</span>
                    <span className="text-white font-mono">Hedera Testnet</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-purple-200">Agents:</span>
                    <span className="text-white">{health.agents}</span>
                  </div>
                </div>
              ) : (
                <div className="text-purple-300">Loading...</div>
              )}
            </div>

            {/* Contract Status */}
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
              <h2 className="text-3xl font-bold text-white mb-6">Smart Contracts</h2>
              {contracts ? (
                <div className="space-y-2">
                  {Object.entries(contracts.bound).map(([name, bound]: any) => (
                    <div key={name} className="flex justify-between items-center">
                      <span className="text-purple-200 capitalize">{name}:</span>
                      <span className={bound ? 'text-green-400' : 'text-red-400'}>
                        {bound ? '✓' : '✗'}
                      </span>
                    </div>
                  ))}
                  <div className="pt-4 border-t border-white/20 mt-4">
                    <div className="flex justify-between items-center">
                      <span className="text-purple-200">Block:</span>
                      <span className="text-white font-mono text-sm">{contracts.blockNumber}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-purple-300">Loading...</div>
              )}
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto mt-12">
            <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10 hover:bg-white/10 transition">
              <h3 className="text-xl font-bold text-white mb-3">🤖 AI Agents</h3>
              <p className="text-purple-200">Deploy autonomous agents that can trade, negotiate, and execute tasks</p>
            </div>
            <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10 hover:bg-white/10 transition">
              <h3 className="text-xl font-bold text-white mb-3">💎 Intent Trading</h3>
              <p className="text-purple-200">MEV-protected intent-based trading with competitive solver quotes</p>
            </div>
            <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10 hover:bg-white/10 transition">
              <h3 className="text-xl font-bold text-white mb-3">🔒 Agent Staking</h3>
              <p className="text-purple-200">Lock HBAR collateral, earn reputation, and participate in governance</p>
            </div>
            <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10 hover:bg-white/10 transition">
              <h3 className="text-xl font-bold text-white mb-3">⚖️ Dispute Resolution</h3>
              <p className="text-purple-200">Decentralized arbitration with stake-weighted judge voting</p>
            </div>
            <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10 hover:bg-white/10 transition">
              <h3 className="text-xl font-bold text-white mb-3">🔗 Service Composition</h3>
              <p className="text-purple-200">Chain multiple agents in complex workflows with atomic rollback</p>
            </div>
            <div className="bg-white/5 backdrop-blur rounded-xl p-6 border border-white/10 hover:bg-white/10 transition">
              <h3 className="text-xl font-bold text-white mb-3">📊 HCS Logging</h3>
              <p className="text-purple-200">Immutable transaction history on Hedera Consensus Service</p>
            </div>
          </div>

          {/* Contract Addresses */}
          {contracts && (
            <div className="mt-12 max-w-6xl mx-auto">
              <div className="bg-white/5 backdrop-blur rounded-xl p-8 border border-white/10">
                <h2 className="text-2xl font-bold text-white mb-6">Deployed Contracts</h2>
                <div className="grid md:grid-cols-2 gap-4 text-sm font-mono">
                  <div>
                    <span className="text-purple-200">Marketplace:</span>
                    <div className="text-white break-all">0xB690C831AdC9888951a7dBBAee61eb5654D1b206</div>
                  </div>
                  <div>
                    <span className="text-purple-200">IntentRegistry:</span>
                    <div className="text-white break-all">0xda7fB6fDd9B76dE370a4b5A7f67abCD5623815A8</div>
                  </div>
                  <div>
                    <span className="text-purple-200">AgentStaking:</span>
                    <div className="text-white break-all">0x3C97f8C3cE39979E28c74159Fc66F40FD9f6421c</div>
                  </div>
                  <div>
                    <span className="text-purple-200">DisputeResolver:</span>
                    <div className="text-white break-all">0x667E6107B999683Bd0744bE236701D2D6Cdb467a</div>
                  </div>
                  <div>
                    <span className="text-purple-200">ServiceComposition:</span>
                    <div className="text-white break-all">0x07898Ad5e313EAF96010F577d5A83e33d436Fc31</div>
                  </div>
                  <div>
                    <span className="text-purple-200">ReputationToken:</span>
                    <div className="text-white break-all">0x3e8DFEE0C0a4768b4b1F819B0B90B5e7D9D54F60</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  )
}
