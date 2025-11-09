// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./ReputationToken.sol";

/**
 * @title AgentStaking
 * @notice Staking mechanism for agents to lock collateral and earn reputation
 * @dev Implements slashing for poor performance and reputation boosts
 */
contract AgentStaking is Ownable, ReentrancyGuard {
    
    ReputationToken public reputationToken;
    
    struct Stake {
        uint256 amount;
        uint256 lockedUntil;
        uint256 reputationEarned;
        uint256 slashCount;
        bool active;
    }
    
    mapping(address => Stake) public stakes;
    mapping(address => bool) public authorizedSlashers; // Contracts that can slash (Marketplace, DisputeResolver)
    
    uint256 public minStakeAmount = 100 ether; // Minimum stake in native token
    uint256 public stakeLockPeriod = 7 days;
    uint256 public reputationMultiplier = 10; // 10 REP per staked token per period
    uint256 public slashPercentage = 20; // 20% slash per incident
    
    event Staked(address indexed agent, uint256 amount);
    event Unstaked(address indexed agent, uint256 amount);
    event Slashed(address indexed agent, uint256 amount, string reason);
    event ReputationEarned(address indexed agent, uint256 amount);
    
    constructor(address _reputationToken) Ownable() {
        reputationToken = ReputationToken(_reputationToken);
    }
    
    /**
     * @notice Stake tokens to become an agent
     */
    function stake() external payable nonReentrant {
        require(msg.value >= minStakeAmount, "Insufficient stake");
        
        Stake storage agentStake = stakes[msg.sender];
        if (agentStake.active) {
            // Add to existing stake
            agentStake.amount += msg.value;
        } else {
            // New stake
            agentStake.amount = msg.value;
            agentStake.lockedUntil = block.timestamp + stakeLockPeriod;
            agentStake.active = true;
        }
        
        emit Staked(msg.sender, msg.value);
    }
    
    /**
     * @notice Unstake tokens after lock period
     */
    function unstake() external nonReentrant {
        Stake storage agentStake = stakes[msg.sender];
        require(agentStake.active, "No active stake");
        require(block.timestamp >= agentStake.lockedUntil, "Still locked");
        
        uint256 amount = agentStake.amount;
        agentStake.active = false;
        agentStake.amount = 0;
        
        // Mint earned reputation
        if (agentStake.reputationEarned > 0) {
            reputationToken.mint(msg.sender, agentStake.reputationEarned);
            emit ReputationEarned(msg.sender, agentStake.reputationEarned);
            agentStake.reputationEarned = 0;
        }
        
        payable(msg.sender).transfer(amount);
        emit Unstaked(msg.sender, amount);
    }
    
    /**
     * @notice Claim earned reputation without unstaking
     */
    function claimReputation() external {
        Stake storage agentStake = stakes[msg.sender];
        require(agentStake.reputationEarned > 0, "No reputation to claim");
        
        uint256 amount = agentStake.reputationEarned;
        agentStake.reputationEarned = 0;
        
        reputationToken.mint(msg.sender, amount);
        emit ReputationEarned(msg.sender, amount);
    }
    
    /**
     * @notice Accrue reputation for active stakers (called periodically)
     */
    function accrueReputation(address agent) external {
        Stake storage agentStake = stakes[agent];
        require(agentStake.active, "No active stake");
        
        // Simple time-based accrual (in production, tie to job completion)
        uint256 earned = (agentStake.amount * reputationMultiplier) / 1 ether;
        agentStake.reputationEarned += earned;
    }
    
    /**
     * @notice Slash agent stake for poor performance (only authorized contracts)
     */
    function slash(address agent, string memory reason) external {
        require(authorizedSlashers[msg.sender], "Not authorized");
        
        Stake storage agentStake = stakes[agent];
        require(agentStake.active, "No active stake");
        
        uint256 slashAmount = (agentStake.amount * slashPercentage) / 100;
        agentStake.amount -= slashAmount;
        agentStake.slashCount++;
        
        // If stake falls below minimum, deactivate
        if (agentStake.amount < minStakeAmount) {
            agentStake.active = false;
        }
        
        emit Slashed(agent, slashAmount, reason);
    }
    
    /**
     * @notice Check if agent has sufficient stake
     */
    function isStaked(address agent) external view returns (bool) {
        return stakes[agent].active && stakes[agent].amount >= minStakeAmount;
    }
    
    /**
     * @notice Get agent stake details
     */
    function getStake(address agent) external view returns (
        uint256 amount,
        uint256 lockedUntil,
        uint256 reputationEarned,
        uint256 slashCount,
        bool active
    ) {
        Stake storage s = stakes[agent];
        return (s.amount, s.lockedUntil, s.reputationEarned, s.slashCount, s.active);
    }
    
    /**
     * @notice Authorize a contract to slash stakes
     */
    function authorizeSlasher(address slasher, bool authorized) external onlyOwner {
        authorizedSlashers[slasher] = authorized;
    }
    
    /**
     * @notice Update staking parameters
     */
    function updateParameters(
        uint256 _minStakeAmount,
        uint256 _stakeLockPeriod,
        uint256 _reputationMultiplier,
        uint256 _slashPercentage
    ) external onlyOwner {
        minStakeAmount = _minStakeAmount;
        stakeLockPeriod = _stakeLockPeriod;
        reputationMultiplier = _reputationMultiplier;
        slashPercentage = _slashPercentage;
    }
}
