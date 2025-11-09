// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title Simple DID Registry
/// @notice Minimal on-chain registry mapping wallets to DID URIs and optional doc hash
/// @dev In production, integrate a full DID method or off-chain resolver verification.
contract DIDRegistry is Ownable {
    struct DID {
        string uri;        // e.g., did:key:z..., did:web:example.com:alice
        bytes32 docHash;   // hash of DID Document for integrity
        bool active;
    }

    mapping(address => DID) public dids;

    event DIDSet(address indexed subject, string uri, bytes32 docHash, bool active);

    function setDID(string calldata uri, bytes32 docHash, bool active) external {
        dids[msg.sender] = DID({uri: uri, docHash: docHash, active: active});
        emit DIDSet(msg.sender, uri, docHash, active);
    }

    function adminSetDID(address subject, string calldata uri, bytes32 docHash, bool active) external onlyOwner {
        dids[subject] = DID({uri: uri, docHash: docHash, active: active});
        emit DIDSet(subject, uri, docHash, active);
    }
}
