const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer:", deployer.address);
  console.log("Balance:", await hre.ethers.provider.getBalance(deployer.address));

  console.log("\n=== Deploying Core Contracts ===");

  // 1. Deploy ReputationToken
  const Rep = await hre.ethers.getContractFactory("ReputationToken");
  const rep = await Rep.deploy();
  await rep.waitForDeployment();
  const repAddr = await rep.getAddress();
  console.log("✅ ReputationToken:", repAddr);

  // 2. Deploy DIDRegistry
  const DID = await hre.ethers.getContractFactory("DIDRegistry");
  const did = await DID.deploy();
  await did.waitForDeployment();
  const didAddr = await did.getAddress();
  console.log("✅ DIDRegistry:", didAddr);

  // 3. Deploy AgentStaking (requires ReputationToken)
  const Staking = await hre.ethers.getContractFactory("AgentStaking");
  const staking = await Staking.deploy(repAddr);
  await staking.waitForDeployment();
  const stakingAddr = await staking.getAddress();
  console.log("✅ AgentStaking:", stakingAddr);

  // 4. Deploy AgentMarketplace
  const Marketplace = await hre.ethers.getContractFactory("AgentMarketplace");
  const market = await Marketplace.deploy();
  await market.waitForDeployment();
  const marketAddr = await market.getAddress();
  console.log("✅ AgentMarketplace:", marketAddr);

  // 5. Deploy DisputeResolver (requires AgentStaking)
  const Dispute = await hre.ethers.getContractFactory("DisputeResolver");
  const dispute = await Dispute.deploy(stakingAddr);
  await dispute.waitForDeployment();
  const disputeAddr = await dispute.getAddress();
  console.log("✅ DisputeResolver:", disputeAddr);

  // 6. Deploy ServiceComposition
  const Composition = await hre.ethers.getContractFactory("ServiceComposition");
  const composition = await Composition.deploy();
  await composition.waitForDeployment();
  const compositionAddr = await composition.getAddress();
  console.log("✅ ServiceComposition:", compositionAddr);

  // 7. Deploy IntentRegistry
  const minStake = hre.ethers.parseEther("10"); // 10 tokens minimum stake
  const IntentReg = await hre.ethers.getContractFactory("IntentRegistry");
  const intentReg = await IntentReg.deploy(minStake);
  await intentReg.waitForDeployment();
  const intentAddr = await intentReg.getAddress();
  console.log("✅ IntentRegistry:", intentAddr);

  // 8. Deploy BestExecutionRebates (PBER)
  const PBER = await hre.ethers.getContractFactory("BestExecutionRebates");
  const pber = await PBER.deploy();
  await pber.waitForDeployment();
  const pberAddr = await pber.getAddress();
  console.log("✅ BestExecutionRebates:", pberAddr);

  console.log("\n=== Deploying DEX Adapters ===");

  // Optional: Deploy DEX adapters if router addresses provided
  const saucerRouter = process.env.SAUCER_ROUTER;
  const heliRouter = process.env.HELI_ROUTER;
  const pangolinRouter = process.env.PANGOLIN_ROUTER;

  if (saucerRouter) {
    const SaucerAdapter = await hre.ethers.getContractFactory("SaucerSwapAdapter");
    const saucerAdapter = await SaucerAdapter.deploy(saucerRouter);
    await saucerAdapter.waitForDeployment();
    console.log("✅ SaucerSwapAdapter:", await saucerAdapter.getAddress());
    
    // Authorize adapter in marketplace
    await market.setAdapterAllowed(await saucerAdapter.getAddress(), true);
    console.log("   → Authorized in Marketplace");
  }

  if (heliRouter) {
    const HeliAdapter = await hre.ethers.getContractFactory("HeliSwapAdapter");
    const heliAdapter = await HeliAdapter.deploy(heliRouter);
    await heliAdapter.waitForDeployment();
    console.log("✅ HeliSwapAdapter:", await heliAdapter.getAddress());
    
    await market.setAdapterAllowed(await heliAdapter.getAddress(), true);
    console.log("   → Authorized in Marketplace");
  }

  if (pangolinRouter) {
    const PangolinAdapter = await hre.ethers.getContractFactory("PangolinAdapter");
    const pangolinAdapter = await PangolinAdapter.deploy(pangolinRouter);
    await pangolinAdapter.waitForDeployment();
    console.log("✅ PangolinAdapter:", await pangolinAdapter.getAddress());
    
    await market.setAdapterAllowed(await pangolinAdapter.getAddress(), true);
    console.log("   → Authorized in Marketplace");
  }

  console.log("\n=== Linking Contracts ===");

  // Authorize Marketplace and DisputeResolver to slash in Staking
  await staking.authorizeSlasher(marketAddr, true);
  console.log("✅ Marketplace authorized to slash");
  
  await staking.authorizeSlasher(disputeAddr, true);
  console.log("✅ DisputeResolver authorized to slash");

  console.log("\n=== Deployment Summary ===");
  console.log("ReputationToken:", repAddr);
  console.log("DIDRegistry:", didAddr);
  console.log("AgentStaking:", stakingAddr);
  console.log("AgentMarketplace:", marketAddr);
  console.log("DisputeResolver:", disputeAddr);
  console.log("ServiceComposition:", compositionAddr);
  console.log("IntentRegistry:", intentAddr);
  console.log("BestExecutionRebates:", pberAddr);

  console.log("\n=== Environment Variables for Backend ===");
  console.log(`REPUTATION_TOKEN_ADDRESS=${repAddr}`);
  console.log(`DID_REGISTRY_ADDRESS=${didAddr}`);
  console.log(`AGENT_STAKING_ADDRESS=${stakingAddr}`);
  console.log(`MARKETPLACE_ADDRESS=${marketAddr}`);
  console.log(`DISPUTE_RESOLVER_ADDRESS=${disputeAddr}`);
  console.log(`SERVICE_COMPOSITION_ADDRESS=${compositionAddr}`);
  console.log(`INTENT_REGISTRY_ADDRESS=${intentAddr}`);
  console.log(`PBER_ADDRESS=${pberAddr}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
