// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/// @title IDEXAdapter
/// @notice Adapter interface to abstract different Hedera DEX routers (SaucerSwap, HeliSwap, Pangolin)
/// @dev Implementations will wrap concrete DEX router calls and normalize return values
interface IDEXAdapter {
    /// @notice Swap an exact amount of input tokens for a minimum amount of output tokens
    /// @param amountIn Amount of input tokens to send
    /// @param amountOutMin Minimum acceptable output amount to protect against slippage
    /// @param path Swap path (token addresses) e.g., [tokenIn, tokenMid, tokenOut]
    /// @param to Recipient of the output tokens
    /// @param deadline Unix timestamp after which the swap is invalid
    /// @return amountOut Actual amount of output tokens received
    function swapExactTokensForTokens(
        uint256 amountIn,
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external returns (uint256 amountOut);

    /// @notice Helper to approve router to spend a given token if needed
    function safeApprove(address token, address spender, uint256 amount) external;
}
