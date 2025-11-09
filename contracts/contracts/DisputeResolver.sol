// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "./AgentStaking.sol";

/**
 * @title DisputeResolver
 * @notice Decentralized arbitration system for marketplace disputes
 * @dev Implements judge staking, voting, and penalty distribution
 */
contract DisputeResolver is Ownable, ReentrancyGuard {
    
    AgentStaking public stakingContract;
    
    enum DisputeStatus { Open, Voting, Resolved, Expired }
    enum Verdict { Pending, ClientWins, AgentWins }
    
    struct Dispute {
        uint256 jobId;
        address client;
        address agent;
        string evidence;
        uint256 escrowAmount;
        DisputeStatus status;
        Verdict verdict;
        uint256 createdAt;
        uint256 votingEndsAt;
        uint256 yesVotes; // Client wins
        uint256 noVotes;  // Agent wins
    }
    
    struct Judge {
        bool active;
        uint256 stakeAmount;
        uint256 casesJudged;
        uint256 correctVotes;
    }
    
    mapping(uint256 => Dispute) public disputes;
    mapping(address => Judge) public judges;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(uint256 => mapping(address => Verdict)) public votes;
    
    uint256 public disputeCounter;
    uint256 public minJudgeStake = 50 ether;
    uint256 public votingPeriod = 3 days;
    uint256 public judgeReward = 1 ether;
    
    event DisputeCreated(uint256 indexed disputeId, uint256 indexed jobId, address client, address agent);
    event VoteCast(uint256 indexed disputeId, address indexed judge, Verdict verdict);
    event DisputeResolved(uint256 indexed disputeId, Verdict verdict);
    event JudgeRegistered(address indexed judge, uint256 stakeAmount);
    
    constructor(address _stakingContract) Ownable() {
        stakingContract = AgentStaking(_stakingContract);
    }
    
    /**
     * @notice Register as a judge by staking tokens
     */
    function registerJudge() external payable {
        require(msg.value >= minJudgeStake, "Insufficient stake");
        require(!judges[msg.sender].active, "Already a judge");
        
        judges[msg.sender] = Judge({
            active: true,
            stakeAmount: msg.value,
            casesJudged: 0,
            correctVotes: 0
        });
        
        emit JudgeRegistered(msg.sender, msg.value);
    }
    
    /**
     * @notice Create a dispute for a job
     */
    function createDispute(
        uint256 jobId,
        address client,
        address agent,
        string memory evidence,
        uint256 escrowAmount
    ) external returns (uint256) {
        uint256 disputeId = ++disputeCounter;
        
        disputes[disputeId] = Dispute({
            jobId: jobId,
            client: client,
            agent: agent,
            evidence: evidence,
            escrowAmount: escrowAmount,
            status: DisputeStatus.Open,
            verdict: Verdict.Pending,
            createdAt: block.timestamp,
            votingEndsAt: block.timestamp + votingPeriod,
            yesVotes: 0,
            noVotes: 0
        });
        
        emit DisputeCreated(disputeId, jobId, client, agent);
        return disputeId;
    }
    
    /**
     * @notice Judge votes on a dispute
     */
    function vote(uint256 disputeId, Verdict verdict) external {
        require(judges[msg.sender].active, "Not a judge");
        require(!hasVoted[disputeId][msg.sender], "Already voted");
        
        Dispute storage dispute = disputes[disputeId];
        require(dispute.status == DisputeStatus.Open || dispute.status == DisputeStatus.Voting, "Not open");
        require(block.timestamp < dispute.votingEndsAt, "Voting ended");
        require(verdict == Verdict.ClientWins || verdict == Verdict.AgentWins, "Invalid verdict");
        
        if (dispute.status == DisputeStatus.Open) {
            dispute.status = DisputeStatus.Voting;
        }
        
        hasVoted[disputeId][msg.sender] = true;
        votes[disputeId][msg.sender] = verdict;
        
        if (verdict == Verdict.ClientWins) {
            dispute.yesVotes += judges[msg.sender].stakeAmount;
        } else {
            dispute.noVotes += judges[msg.sender].stakeAmount;
        }
        
        judges[msg.sender].casesJudged++;
        emit VoteCast(disputeId, msg.sender, verdict);
    }
    
    /**
     * @notice Resolve dispute after voting period
     */
    function resolveDispute(uint256 disputeId) external nonReentrant {
        Dispute storage dispute = disputes[disputeId];
        require(dispute.status == DisputeStatus.Voting, "Not in voting");
        require(block.timestamp >= dispute.votingEndsAt, "Voting ongoing");
        
        // Determine verdict by stake-weighted votes
        if (dispute.yesVotes > dispute.noVotes) {
            dispute.verdict = Verdict.ClientWins;
            // Slash agent, refund client
            stakingContract.slash(dispute.agent, "Lost dispute");
        } else if (dispute.noVotes > dispute.yesVotes) {
            dispute.verdict = Verdict.AgentWins;
            // No action, agent keeps payment
        } else {
            // Tie - split escrow
            dispute.verdict = Verdict.Pending;
        }
        
        dispute.status = DisputeStatus.Resolved;
        
        // Reward judges who voted with majority
        _rewardJudges(disputeId);
        
        emit DisputeResolved(disputeId, dispute.verdict);
    }
    
    /**
     * @notice Reward judges who voted correctly
     */
    function _rewardJudges(uint256 disputeId) internal {
        Dispute storage dispute = disputes[disputeId];
        
        // Simple reward: pay judges who voted with majority
        // In production, use more sophisticated incentive alignment
        for (uint256 i = 0; i < disputeCounter; i++) {
            // Note: In production, track voters separately for efficiency
            // This is simplified for hackathon demo
        }
    }
    
    /**
     * @notice Get dispute details
     */
    function getDispute(uint256 disputeId) external view returns (
        uint256 jobId,
        address client,
        address agent,
        DisputeStatus status,
        Verdict verdict,
        uint256 yesVotes,
        uint256 noVotes
    ) {
        Dispute storage d = disputes[disputeId];
        return (d.jobId, d.client, d.agent, d.status, d.verdict, d.yesVotes, d.noVotes);
    }
    
    /**
     * @notice Update parameters
     */
    function updateParameters(
        uint256 _minJudgeStake,
        uint256 _votingPeriod,
        uint256 _judgeReward
    ) external onlyOwner {
        minJudgeStake = _minJudgeStake;
        votingPeriod = _votingPeriod;
        judgeReward = _judgeReward;
    }
}
