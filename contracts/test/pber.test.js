const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("BestExecutionRebates", () => {
  let token; let pber; let owner; let user;

  beforeEach(async () => {
    [owner, user] = await ethers.getSigners();
    const ERC20 = await ethers.getContractFactory("ReputationToken");
    token = await ERC20.deploy();
    await token.waitForDeployment();

    const PBER = await ethers.getContractFactory("BestExecutionRebates");
    pber = await PBER.deploy();
    await pber.waitForDeployment();

    // Mint tokens to owner and fund pool
    await token.connect(owner).mint(owner.address, ethers.parseEther("100"));
    await token.connect(owner).approve(await pber.getAddress(), ethers.parseEther("50"));
    await pber.connect(owner).fundPool(await token.getAddress(), ethers.parseEther("50"));
  });

  it("pays rebate on shortfall", async () => {
    const tradeId = ethers.keccak256(ethers.toUtf8Bytes("trade-1"));
    await pber.openTrade(tradeId, user.address, await token.getAddress());
    await pber.recordQuote(tradeId, owner.address, ethers.parseEther("10")); // best quote 10
    await pber.setExecution(tradeId, ethers.parseEther("9")); // actual 9

    const balBefore = await token.balanceOf(user.address);
    await pber.connect(user).claimRebate(tradeId);
    const balAfter = await token.balanceOf(user.address);
    // rebateBps default 50% -> shortfall 1, rebate 0.5
    expect(balAfter - balBefore).to.equal(ethers.parseEther("0.5"));
  });

  it("no rebate when execution >= best", async () => {
    const tradeId = ethers.keccak256(ethers.toUtf8Bytes("trade-2"));
    await pber.openTrade(tradeId, user.address, await token.getAddress());
    await pber.recordQuote(tradeId, owner.address, ethers.parseEther("10"));
    await pber.setExecution(tradeId, ethers.parseEther("10")); // exact match
    const balBefore = await token.balanceOf(user.address);
    await pber.connect(user).claimRebate(tradeId);
    const balAfter = await token.balanceOf(user.address);
    expect(balAfter).to.equal(balBefore);
  });
});
