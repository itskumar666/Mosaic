// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "../interfaces/IDEXAdapter.sol";
import "../interfaces/IUniswapV2Router02.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title HeliSwapAdapter
 * @notice Adapter for HeliSwap DEX on Hedera (UniswapV2-compatible)
 */
contract HeliSwapAdapter is IDEXAdapter {
    IUniswapV2Router02 public immutable router;
    
    constructor(address _router) {
        require(_router != address(0), "Invalid router");
        router = IUniswapV2Router02(_router);
    }
    
    function swapExactTokensForTokens(
        uint256 amountIn,
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external override returns (uint256 amountOut) {
        require(path.length >= 2, "Invalid path");
        
        // Transfer tokens from sender
        IERC20(path[0]).transferFrom(msg.sender, address(this), amountIn);
        
        // Approve router
        _safeApprove(path[0], address(router), amountIn);
        
        // Execute swap
        uint256[] memory amounts = router.swapExactTokensForTokens(
            amountIn,
            amountOutMin,
            path,
            to,
            deadline
        );
        
        return amounts[amounts.length - 1];
    }
    
    function safeApprove(address token, address spender, uint256 amount) external override {
        _safeApprove(token, spender, amount);
    }
    
    function _safeApprove(address token, address spender, uint256 amount) internal {
        IERC20 erc20 = IERC20(token);
        uint256 currentAllowance = erc20.allowance(address(this), spender);
        
        if (currentAllowance != 0) {
            erc20.approve(spender, 0);
        }
        
        erc20.approve(spender, amount);
    }
}
