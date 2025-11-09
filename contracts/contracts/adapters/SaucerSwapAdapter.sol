// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IDEXAdapter} from "../interfaces/IDEXAdapter.sol";
import {IUniswapV2Router02} from "../interfaces/IUniswapV2Router02.sol";

/// @title SaucerSwapAdapter
/// @notice Simple adapter wrapping a UniswapV2-style router (e.g., SaucerSwap)
contract SaucerSwapAdapter is IDEXAdapter {
    address public immutable router;

    constructor(address _router) {
        require(_router != address(0), "router=0");
        router = _router;
    }

    function swapExactTokensForTokens(
        uint256 amountIn,
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external override returns (uint256 amountOut) {
        IERC20(path[0]).transferFrom(msg.sender, address(this), amountIn);
        IERC20(path[0]).approve(router, amountIn);

        uint[] memory amounts = IUniswapV2Router02(router).swapExactTokensForTokens(
            amountIn,
            amountOutMin,
            path,
            to,
            deadline
        );
        amountOut = amounts[amounts.length - 1];
    }

    function safeApprove(address token, address spender, uint256 amount) external override {
        // Reset to zero then set, to be safe across ERC20 implementations
        IERC20(token).approve(spender, 0);
        IERC20(token).approve(spender, amount);
    }
}
