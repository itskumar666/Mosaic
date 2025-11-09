// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title BestExecutionRebates (PBER)
/// @notice Records pre-trade quotes and post-trade execution, and pays a rebate if execution
///         was provably worse than the best available quote at commit time.
/// @dev MVP: Trust-minimal but not fully trustless; designed for demo and iteration.
contract BestExecutionRebates is Ownable {
    struct Quote {
        address adapter;       // DEX adapter that produced the quote
        address outputToken;   // Token expected out (rebate pool token must match)
        uint256 amountIn;      // Input amount quoted
        uint256 expectedOut;   // Expected out from adapter path
        uint256 timestamp;     // Quote time
    }

    struct Trade {
        address user;
        address outputToken;
        uint256 bestExpectedOut; // best of all recorded quotes
        uint256 actualOut;       // filled amount
        bool executed;
        bool rebated;
    }

    /// @notice basis points for rebate share of shortfall (e.g., 5000 = 50%)
    uint256 public rebateBps = 5000;
    uint256 public constant BPS = 10_000;

    /// @notice token -> pool balance accounted via contract balance of that token
    mapping(bytes32 => Trade) public trades; // tradeId => Trade

    event TradeOpened(bytes32 indexed tradeId, address indexed user, address outputToken);
    event QuoteRecorded(bytes32 indexed tradeId, address adapter, uint256 expectedOut);
    event TradeExecuted(bytes32 indexed tradeId, uint256 actualOut);
    event RebatePaid(bytes32 indexed tradeId, address indexed user, uint256 rebateAmount, address token);

    function setRebateBps(uint256 bps) external onlyOwner {
        require(bps <= BPS, "bps>100%");
        rebateBps = bps;
    }

    /// @notice Open a trade context to begin recording quotes
    function openTrade(bytes32 tradeId, address user, address outputToken) external {
        require(trades[tradeId].user == address(0), "exists");
        trades[tradeId] = Trade({
            user: user,
            outputToken: outputToken,
            bestExpectedOut: 0,
            actualOut: 0,
            executed: false,
            rebated: false
        });
        emit TradeOpened(tradeId, user, outputToken);
    }

    /// @notice Record a quote for a tradeId; can be called by aggregators/solvers pre-execution
    function recordQuote(bytes32 tradeId, address adapter, uint256 expectedOut) external {
        Trade storage t = trades[tradeId];
        require(t.user != address(0), "no trade");
        require(!t.executed, "already executed");
        if (expectedOut > t.bestExpectedOut) {
            t.bestExpectedOut = expectedOut;
        }
        emit QuoteRecorded(tradeId, adapter, expectedOut);
    }

    /// @notice Set the actual execution out amount (post-trade)
    function setExecution(bytes32 tradeId, uint256 actualOut) external {
        Trade storage t = trades[tradeId];
        require(t.user != address(0), "no trade");
        require(!t.executed, "dupe");
        t.actualOut = actualOut;
        t.executed = true;
        emit TradeExecuted(tradeId, actualOut);
    }

    /// @notice Fund the rebate pool by transferring tokens to this contract
    function fundPool(address token, uint256 amount) external {
        IERC20(token).transferFrom(msg.sender, address(this), amount);
    }

    /// @notice Claim a rebate if execution was worse than best quote
    function claimRebate(bytes32 tradeId) external {
        Trade storage t = trades[tradeId];
        require(t.executed, "not executed");
        require(!t.rebated, "claimed");
        require(msg.sender == t.user, "not user");
        if (t.actualOut >= t.bestExpectedOut) {
            t.rebated = true; // nothing to pay
            emit RebatePaid(tradeId, t.user, 0, t.outputToken);
            return;
        }
        uint256 shortfall = t.bestExpectedOut - t.actualOut;
        uint256 rebate = (shortfall * rebateBps) / BPS;
        uint256 bal = IERC20(t.outputToken).balanceOf(address(this));
        if (rebate > bal) rebate = bal;
        if (rebate > 0) {
            IERC20(t.outputToken).transfer(t.user, rebate);
        }
        t.rebated = true;
        emit RebatePaid(tradeId, t.user, rebate, t.outputToken);
    }
}
