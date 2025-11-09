// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {IDEXAdapter} from "./interfaces/IDEXAdapter.sol";

/// @title Agent Marketplace with Swap-and-Pay and DID references
/// @notice Buyers post jobs, agents accept, deliver, and get paid. Supports multi-token payments
///         and integrates with DEX adapters to swap buyer token -> agent payout token.
/// @dev DID is stored as a string (URI). For production, pair with a DIDRegistry for verification.
contract AgentMarketplace is Ownable, ReentrancyGuard {
    struct Agent {
        address wallet;
        string did;           // DID URI (e.g., did:key:..., did:web:...)
        address payoutToken;  // Preferred ERC20 token for payouts
        bool active;
    }

    struct Job {
        address buyer;
        address fundingToken; // Token buyer used to fund the job
        uint256 fundedAmount; // Amount funded (held in contract)
        address agent;
        uint256 feeAmount;    // Payment to agent upon approval
        uint256 deadline;     // Optional deadline for delivery
        string serviceURI;    // Off-chain description/spec
        bytes32 resultHash;   // Hash of delivered result (e.g., IPFS CID hash)
        Status status;
    }

    enum Status { None, Open, Accepted, Delivered, Approved, Disputed, Refunded }

    event AgentRegistered(uint256 indexed agentId, address wallet, string did, address payoutToken);
    event AgentUpdated(uint256 indexed agentId, address wallet, string did, address payoutToken, bool active);
    event JobCreated(uint256 indexed jobId, address indexed buyer, address fundingToken, uint256 amount, uint256 deadline, string serviceURI);
    event JobAccepted(uint256 indexed jobId, uint256 indexed agentId, address agent);
    event JobDelivered(uint256 indexed jobId, bytes32 resultHash);
    event JobApproved(uint256 indexed jobId, address indexed agent, uint256 paidAmount, address paidToken);
    event JobDisputed(uint256 indexed jobId, string reason);
    event JobRefunded(uint256 indexed jobId, uint256 refundAmount);

    mapping(uint256 => Agent) public agents;
    uint256 public agentCount;

    mapping(uint256 => Job) public jobs;
    uint256 public jobCount;

    /// @notice Optional allowlist of accepted DEX adapters
    mapping(address => bool) public allowedAdapters;

    modifier onlyBuyer(uint256 jobId) {
        require(jobs[jobId].buyer == msg.sender, "Not job buyer");
        _;
    }

    modifier onlyActiveAgent(uint256 agentId) {
        require(agents[agentId].active, "Agent not active");
        require(agents[agentId].wallet == msg.sender, "Not agent wallet");
        _;
    }

    function setAdapterAllowed(address adapter, bool allowed) external onlyOwner {
        allowedAdapters[adapter] = allowed;
    }

    function registerAgent(string calldata did, address payoutToken) external returns (uint256 agentId) {
        agentId = ++agentCount;
        agents[agentId] = Agent({
            wallet: msg.sender,
            did: did,
            payoutToken: payoutToken,
            active: true
        });
        emit AgentRegistered(agentId, msg.sender, did, payoutToken);
    }

    function updateAgent(uint256 agentId, string calldata did, address payoutToken, bool active) external onlyActiveAgent(agentId) {
        Agent storage a = agents[agentId];
        a.did = did;
        a.payoutToken = payoutToken;
        a.active = active;
        emit AgentUpdated(agentId, a.wallet, did, payoutToken, active);
    }

    /// @notice Buyer creates a job and funds it with ERC20 tokens
    function createJob(
        address fundingToken,
        uint256 amount,
        uint256 deadline,
        string calldata serviceURI
    ) external nonReentrant returns (uint256 jobId) {
        require(amount > 0, "amount=0");
        require(fundingToken != address(0), "token=0");

        // Pull funds from buyer into contract escrow
        IERC20(fundingToken).transferFrom(msg.sender, address(this), amount);

        jobId = ++jobCount;
        jobs[jobId] = Job({
            buyer: msg.sender,
            fundingToken: fundingToken,
            fundedAmount: amount,
            agent: address(0),
            feeAmount: amount,
            deadline: deadline,
            serviceURI: serviceURI,
            resultHash: 0x0,
            status: Status.Open
        });

        emit JobCreated(jobId, msg.sender, fundingToken, amount, deadline, serviceURI);
    }

    /// @notice Agent accepts an open job
    function acceptJob(uint256 jobId, uint256 agentId) external onlyActiveAgent(agentId) {
        Job storage j = jobs[jobId];
        require(j.status == Status.Open, "Not open");
        j.agent = msg.sender;
        j.status = Status.Accepted;
        emit JobAccepted(jobId, agentId, msg.sender);
    }

    /// @notice Agent delivers the result by committing to a result hash (e.g., IPFS CID hash)
    function deliver(uint256 jobId, bytes32 resultHash) external {
        Job storage j = jobs[jobId];
        require(j.status == Status.Accepted, "Not accepted");
        require(j.agent == msg.sender, "Not job agent");
        j.resultHash = resultHash;
        j.status = Status.Delivered;
        emit JobDelivered(jobId, resultHash);
    }

    /// @notice Buyer approves result and pays agent. Optionally swap funding token into agent's payout token using an adapter.
    /// @param jobId The job to approve
    /// @param adapter Address of allowed DEX adapter (set 0 to pay without swap)
    /// @param path Swap path for adapter (ignored if adapter=0)
    /// @param minOut Minimum amount out when swapping (ignored if adapter=0)
    function approveAndPay(
        uint256 jobId,
        address adapter,
        address[] calldata path,
        uint256 minOut
    ) external nonReentrant onlyBuyer(jobId) {
        Job storage j = jobs[jobId];
        require(j.status == Status.Delivered, "Not delivered");
        require(j.fundedAmount > 0, "No funds");
        require(j.agent != address(0), "No agent");

        address paidToken = j.fundingToken;
        uint256 payAmount = j.feeAmount;

        if (adapter != address(0)) {
            require(allowedAdapters[adapter], "Adapter not allowed");
            // Approve adapter to spend funding tokens held by marketplace
            IERC20(j.fundingToken).approve(adapter, payAmount);
            uint256 deadline = block.timestamp + 900; // 15 minutes
            uint256 out = IDEXAdapter(adapter).swapExactTokensForTokens(
                payAmount,
                minOut,
                path,
                address(this),
                deadline
            );
            require(out >= minOut, "Slippage");
            paidToken = path[path.length - 1];
            // Update the escrowed amount to swapped token balance to pay out
            j.fundedAmount = out;
            payAmount = out;
        }

        // Pay agent
        IERC20(paidToken).transfer(j.agent, payAmount);
        j.status = Status.Approved;

        emit JobApproved(jobId, j.agent, payAmount, paidToken);
    }

    /// @notice Buyer opens a dispute (manual or automated arbitration can be built on top)
    function dispute(uint256 jobId, string calldata reason) external onlyBuyer(jobId) {
        Job storage j = jobs[jobId];
        require(j.status == Status.Delivered || j.status == Status.Accepted, "Invalid state");
        j.status = Status.Disputed;
        emit JobDisputed(jobId, reason);
    }

    /// @notice Owner can refund buyer in case of cancellation or resolved dispute
    function refund(uint256 jobId) external onlyOwner nonReentrant {
        Job storage j = jobs[jobId];
        require(j.status == Status.Open || j.status == Status.Disputed, "Invalid state");
        uint256 amt = j.fundedAmount;
        j.fundedAmount = 0;
        j.status = Status.Refunded;
        IERC20(j.fundingToken).transfer(j.buyer, amt);
        emit JobRefunded(jobId, amt);
    }
}
