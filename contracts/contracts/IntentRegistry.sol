// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title IntentRegistry
 * @notice Intent-based trading system where users post intents and solvers compete
 * @dev Implements commit-reveal for MEV protection and competitive quote system
 */
contract IntentRegistry is Ownable, ReentrancyGuard {
    
    struct Intent {
        address user;
        address tokenIn;
        address tokenOut;
        uint256 amountIn;
        uint256 minAmountOut;
        uint256 deadline;
        bytes32 commitHash; // For commit-reveal
        bool settled;
        bool cancelled;
    }
    
    struct Quote {
        address solver;
        uint256 intentId;
        uint256 amountOut;
        bytes32 commitHash;
        uint256 commitBlock;
        bool revealed;
        bytes executionData; // Revealed path/strategy
    }
    
    mapping(uint256 => Intent) public intents;
    mapping(uint256 => Quote[]) public quotes;
    mapping(uint256 => mapping(address => bool)) public hasQuoted;
    
    uint256 public intentCounter;
    uint256 public commitRevealDelay = 2; // blocks
    uint256 public minStake; // Minimum solver stake
    
    event IntentCreated(uint256 indexed intentId, address indexed user, address tokenIn, address tokenOut, uint256 amountIn);
    event QuoteCommitted(uint256 indexed intentId, address indexed solver, bytes32 commitHash);
    event QuoteRevealed(uint256 indexed intentId, address indexed solver, uint256 amountOut);
    event IntentSettled(uint256 indexed intentId, address indexed solver, uint256 amountOut);
    event IntentCancelled(uint256 indexed intentId);
    
    constructor(uint256 _minStake) Ownable() {
        minStake = _minStake;
    }
    
    /**
     * @notice Create a new intent
     */
    function createIntent(
        address tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 minAmountOut,
        uint256 deadline
    ) external returns (uint256) {
        require(deadline > block.timestamp, "Invalid deadline");
        require(amountIn > 0, "Invalid amount");
        
        // Transfer tokens to escrow
        IERC20(tokenIn).transferFrom(msg.sender, address(this), amountIn);
        
        uint256 intentId = ++intentCounter;
        intents[intentId] = Intent({
            user: msg.sender,
            tokenIn: tokenIn,
            tokenOut: tokenOut,
            amountIn: amountIn,
            minAmountOut: minAmountOut,
            deadline: deadline,
            commitHash: bytes32(0),
            settled: false,
            cancelled: false
        });
        
        emit IntentCreated(intentId, msg.sender, tokenIn, tokenOut, amountIn);
        return intentId;
    }
    
    /**
     * @notice Solver commits a quote (hash of amountOut + secret)
     */
    function commitQuote(uint256 intentId, bytes32 commitHash) external {
        Intent storage intent = intents[intentId];
        require(!intent.settled && !intent.cancelled, "Intent finalized");
        require(block.timestamp < intent.deadline, "Intent expired");
        require(!hasQuoted[intentId][msg.sender], "Already quoted");
        
        quotes[intentId].push(Quote({
            solver: msg.sender,
            intentId: intentId,
            amountOut: 0,
            commitHash: commitHash,
            commitBlock: block.number,
            revealed: false,
            executionData: ""
        }));
        
        hasQuoted[intentId][msg.sender] = true;
        emit QuoteCommitted(intentId, msg.sender, commitHash);
    }
    
    /**
     * @notice Solver reveals their quote after commit-reveal delay
     */
    function revealQuote(
        uint256 intentId,
        uint256 quoteIndex,
        uint256 amountOut,
        bytes memory executionData,
        bytes32 secret
    ) external {
        Quote storage quote = quotes[intentId][quoteIndex];
        require(quote.solver == msg.sender, "Not quote owner");
        require(!quote.revealed, "Already revealed");
        require(block.number >= quote.commitBlock + commitRevealDelay, "Too early");
        
        // Verify commit
        bytes32 expectedHash = keccak256(abi.encodePacked(amountOut, executionData, secret));
        require(expectedHash == quote.commitHash, "Invalid reveal");
        
        quote.amountOut = amountOut;
        quote.executionData = executionData;
        quote.revealed = true;
        
        emit QuoteRevealed(intentId, msg.sender, amountOut);
    }
    
    /**
     * @notice Settle intent with best revealed quote
     */
    function settleIntent(uint256 intentId) external nonReentrant {
        Intent storage intent = intents[intentId];
        require(!intent.settled && !intent.cancelled, "Intent finalized");
        require(block.timestamp < intent.deadline, "Intent expired");
        
        // Find best revealed quote
        Quote[] storage intentQuotes = quotes[intentId];
        uint256 bestAmount = 0;
        uint256 bestIndex = type(uint256).max;
        
        for (uint256 i = 0; i < intentQuotes.length; i++) {
            if (intentQuotes[i].revealed && intentQuotes[i].amountOut > bestAmount) {
                bestAmount = intentQuotes[i].amountOut;
                bestIndex = i;
            }
        }
        
        require(bestIndex != type(uint256).max, "No valid quotes");
        require(bestAmount >= intent.minAmountOut, "No quote meets minimum");
        
        Quote storage winningQuote = intentQuotes[bestIndex];
        
        // Transfer tokenIn to solver
        IERC20(intent.tokenIn).transfer(winningQuote.solver, intent.amountIn);
        
        // Solver must deliver tokenOut to user (verified off-chain or with additional logic)
        // For hackathon MVP, we assume solver delivers; production needs delivery verification
        
        intent.settled = true;
        emit IntentSettled(intentId, winningQuote.solver, bestAmount);
    }
    
    /**
     * @notice Cancel intent and refund (only if no quotes or expired)
     */
    function cancelIntent(uint256 intentId) external {
        Intent storage intent = intents[intentId];
        require(intent.user == msg.sender, "Not intent owner");
        require(!intent.settled, "Already settled");
        require(block.timestamp >= intent.deadline || quotes[intentId].length == 0, "Cannot cancel");
        
        intent.cancelled = true;
        IERC20(intent.tokenIn).transfer(intent.user, intent.amountIn);
        
        emit IntentCancelled(intentId);
    }
    
    /**
     * @notice Get quote count for an intent
     */
    function getQuoteCount(uint256 intentId) external view returns (uint256) {
        return quotes[intentId].length;
    }
    
    /**
     * @notice Update commit-reveal delay
     */
    function setCommitRevealDelay(uint256 _delay) external onlyOwner {
        commitRevealDelay = _delay;
    }
}
