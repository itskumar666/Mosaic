// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title ReputationToken (REP)
/// @notice Simple ERC20 used as on-chain reputation points issued by marketplace/governance
contract ReputationToken is ERC20, Ownable {
    constructor() ERC20("Agent Reputation", "AREP") {}

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}
