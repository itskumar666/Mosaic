// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title ServiceComposition
 * @notice Enables chaining multiple agent services into complex workflows
 * @dev Supports conditional execution, rollback on failure, and atomic execution
 */
contract ServiceComposition is Ownable, ReentrancyGuard {
    
    enum StepStatus { Pending, Executing, Completed, Failed, Skipped }
    enum CompositionStatus { Created, Executing, Completed, Failed, RolledBack }
    
    struct Step {
        address agent;
        uint256 agentId;
        string serviceURI;
        bytes32 resultHash;
        StepStatus status;
        uint256 payment;
        bool conditional; // Can be skipped if previous step fails
    }
    
    struct Composition {
        address creator;
        address fundingToken;
        uint256 totalFunded;
        uint256 remainingFunds;
        CompositionStatus status;
        uint256 currentStep;
        uint256 createdAt;
        uint256 deadline;
    }
    
    mapping(uint256 => Composition) public compositions;
    mapping(uint256 => Step[]) public steps;
    
    uint256 public compositionCounter;
    
    event CompositionCreated(uint256 indexed compositionId, address indexed creator, uint256 stepCount);
    event StepExecuting(uint256 indexed compositionId, uint256 stepIndex, address agent);
    event StepCompleted(uint256 indexed compositionId, uint256 stepIndex, bytes32 resultHash);
    event StepFailed(uint256 indexed compositionId, uint256 stepIndex, string reason);
    event CompositionCompleted(uint256 indexed compositionId);
    event CompositionRolledBack(uint256 indexed compositionId, uint256 refundAmount);
    
    constructor() Ownable() {}
    
    /**
     * @notice Create a new service composition workflow
     */
    function createComposition(
        address fundingToken,
        uint256 totalAmount,
        uint256 deadline,
        Step[] memory workflowSteps
    ) external nonReentrant returns (uint256) {
        require(workflowSteps.length > 0, "Empty workflow");
        require(totalAmount > 0, "Invalid funding");
        
        // Verify payments sum correctly
        uint256 totalPayments = 0;
        for (uint256 i = 0; i < workflowSteps.length; i++) {
            totalPayments += workflowSteps[i].payment;
        }
        require(totalPayments <= totalAmount, "Overpayment");
        
        // Transfer funds to escrow
        IERC20(fundingToken).transferFrom(msg.sender, address(this), totalAmount);
        
        uint256 compositionId = ++compositionCounter;
        
        compositions[compositionId] = Composition({
            creator: msg.sender,
            fundingToken: fundingToken,
            totalFunded: totalAmount,
            remainingFunds: totalAmount,
            status: CompositionStatus.Created,
            currentStep: 0,
            createdAt: block.timestamp,
            deadline: deadline
        });
        
        // Store steps
        for (uint256 i = 0; i < workflowSteps.length; i++) {
            steps[compositionId].push(workflowSteps[i]);
        }
        
        emit CompositionCreated(compositionId, msg.sender, workflowSteps.length);
        return compositionId;
    }
    
    /**
     * @notice Start executing the composition
     */
    function startExecution(uint256 compositionId) external {
        Composition storage comp = compositions[compositionId];
        require(comp.creator == msg.sender || owner() == msg.sender, "Not authorized");
        require(comp.status == CompositionStatus.Created, "Already started");
        require(block.timestamp < comp.deadline, "Expired");
        
        comp.status = CompositionStatus.Executing;
        _executeNextStep(compositionId);
    }
    
    /**
     * @notice Agent delivers result for current step
     */
    function deliverStep(uint256 compositionId, uint256 stepIndex, bytes32 resultHash) external {
        Composition storage comp = compositions[compositionId];
        require(comp.status == CompositionStatus.Executing, "Not executing");
        
        Step storage step = steps[compositionId][stepIndex];
        require(step.agent == msg.sender, "Not step agent");
        require(step.status == StepStatus.Executing, "Not executing step");
        
        step.resultHash = resultHash;
        step.status = StepStatus.Completed;
        
        // Pay agent
        IERC20(comp.fundingToken).transfer(step.agent, step.payment);
        comp.remainingFunds -= step.payment;
        
        emit StepCompleted(compositionId, stepIndex, resultHash);
        
        // Move to next step
        comp.currentStep++;
        if (comp.currentStep < steps[compositionId].length) {
            _executeNextStep(compositionId);
        } else {
            _completeComposition(compositionId);
        }
    }
    
    /**
     * @notice Mark step as failed and handle rollback/conditional logic
     */
    function failStep(uint256 compositionId, uint256 stepIndex, string memory reason) external {
        Composition storage comp = compositions[compositionId];
        require(comp.creator == msg.sender || owner() == msg.sender, "Not authorized");
        
        Step storage step = steps[compositionId][stepIndex];
        require(step.status == StepStatus.Executing, "Not executing");
        
        step.status = StepStatus.Failed;
        emit StepFailed(compositionId, stepIndex, reason);
        
        // Check if next step is conditional
        comp.currentStep++;
        if (comp.currentStep < steps[compositionId].length) {
            Step storage nextStep = steps[compositionId][comp.currentStep];
            if (nextStep.conditional) {
                // Skip conditional step and try next
                nextStep.status = StepStatus.Skipped;
                comp.currentStep++;
                if (comp.currentStep < steps[compositionId].length) {
                    _executeNextStep(compositionId);
                } else {
                    _completeComposition(compositionId);
                }
            } else {
                // Non-conditional step after failure = rollback
                _rollback(compositionId);
            }
        } else {
            _completeComposition(compositionId);
        }
    }
    
    /**
     * @notice Internal: Execute next step in workflow
     */
    function _executeNextStep(uint256 compositionId) internal {
        Composition storage comp = compositions[compositionId];
        Step storage step = steps[compositionId][comp.currentStep];
        
        step.status = StepStatus.Executing;
        emit StepExecuting(compositionId, comp.currentStep, step.agent);
    }
    
    /**
     * @notice Internal: Complete composition successfully
     */
    function _completeComposition(uint256 compositionId) internal {
        Composition storage comp = compositions[compositionId];
        comp.status = CompositionStatus.Completed;
        
        // Refund any remaining funds
        if (comp.remainingFunds > 0) {
            IERC20(comp.fundingToken).transfer(comp.creator, comp.remainingFunds);
            comp.remainingFunds = 0;
        }
        
        emit CompositionCompleted(compositionId);
    }
    
    /**
     * @notice Internal: Rollback composition and refund
     */
    function _rollback(uint256 compositionId) internal {
        Composition storage comp = compositions[compositionId];
        comp.status = CompositionStatus.RolledBack;
        
        // Refund remaining funds
        uint256 refund = comp.remainingFunds;
        comp.remainingFunds = 0;
        
        if (refund > 0) {
            IERC20(comp.fundingToken).transfer(comp.creator, refund);
        }
        
        emit CompositionRolledBack(compositionId, refund);
    }
    
    /**
     * @notice Get composition details
     */
    function getComposition(uint256 compositionId) external view returns (
        address creator,
        CompositionStatus status,
        uint256 currentStep,
        uint256 stepCount,
        uint256 remainingFunds
    ) {
        Composition storage comp = compositions[compositionId];
        return (
            comp.creator,
            comp.status,
            comp.currentStep,
            steps[compositionId].length,
            comp.remainingFunds
        );
    }
    
    /**
     * @notice Get step details
     */
    function getStep(uint256 compositionId, uint256 stepIndex) external view returns (
        address agent,
        uint256 agentId,
        StepStatus status,
        bytes32 resultHash,
        uint256 payment,
        bool conditional
    ) {
        require(stepIndex < steps[compositionId].length, "Invalid step");
        Step storage step = steps[compositionId][stepIndex];
        return (
            step.agent,
            step.agentId,
            step.status,
            step.resultHash,
            step.payment,
            step.conditional
        );
    }
}
