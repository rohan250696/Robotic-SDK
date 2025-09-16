// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * RobotLogger - A smart contract for logging robot actions on-chain
 * This contract provides a decentralized way to record robot activities
 */

 // agung -> 0xF942c7A3d1De91DEc0Ac1f80a385F5b8BA853cb6


contract RobotLogger {
    struct RobotAction {
        string robotId;
        string actionType;
        uint256 timestamp;
        string parameters;
        string result;
        bool success;
        string ipfsHash; // For storing additional data on IPFS
    }

    struct RobotSensorData {
        string robotId;
        string sensorType;
        uint256 timestamp;
        string data;
        string ipfsHash;
    }

    // Events
    event ActionLogged(
        uint256 indexed logId,
        string indexed robotId,
        string actionType,
        uint256 timestamp,
        bool success
    );

    event SensorDataLogged(
        uint256 indexed logId,
        string indexed robotId,
        string sensorType,
        uint256 timestamp
    );

    event RobotRegistered(
        string indexed robotId,
        address owner,
        uint256 timestamp
    );

    // State variables
    mapping(string => address) public robotOwners;
    mapping(string => bool) public registeredRobots;
    
    RobotAction[] public actions;
    RobotSensorData[] public sensorData;
    
    address public owner;
    uint256 public totalActions;
    uint256 public totalSensorLogs;

    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }

    modifier onlyRobotOwner(string memory robotId) {
        require(
            robotOwners[robotId] == msg.sender,
            "Only robot owner can log for this robot"
        );
        _;
    }

    modifier onlyRegisteredRobot(string memory robotId) {
        require(registeredRobots[robotId], "Robot not registered");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /**
     * Register a new robot
     */
    function registerRobot(string memory robotId) external {
        require(!registeredRobots[robotId], "Robot already registered");
        
        robotOwners[robotId] = msg.sender;
        registeredRobots[robotId] = true;
        
        emit RobotRegistered(robotId, msg.sender, block.timestamp);
    }

    /**
     * Log a robot action
     */
    function logAction(
        string memory robotId,
        string memory actionType,
        string memory parameters,
        string memory result,
        bool success,
        string memory ipfsHash
    ) external onlyRegisteredRobot(robotId) onlyRobotOwner(robotId) {
        RobotAction memory newAction = RobotAction({
            robotId: robotId,
            actionType: actionType,
            timestamp: block.timestamp,
            parameters: parameters,
            result: result,
            success: success,
            ipfsHash: ipfsHash
        });

        actions.push(newAction);
        totalActions++;

        emit ActionLogged(
            totalActions - 1,
            robotId,
            actionType,
            block.timestamp,
            success
        );
    }

    /**
     * Log sensor data
     */
    function logSensorData(
        string memory robotId,
        string memory sensorType,
        string memory data,
        string memory ipfsHash
    ) external onlyRegisteredRobot(robotId) onlyRobotOwner(robotId) {
        RobotSensorData memory newSensorData = RobotSensorData({
            robotId: robotId,
            sensorType: sensorType,
            timestamp: block.timestamp,
            data: data,
            ipfsHash: ipfsHash
        });

        sensorData.push(newSensorData);
        totalSensorLogs++;

        emit SensorDataLogged(
            totalSensorLogs - 1,
            robotId,
            sensorType,
            block.timestamp
        );
    }

    /**
     * Get action by ID
     */
    function getAction(uint256 actionId) external view returns (RobotAction memory) {
        require(actionId < actions.length, "Action ID out of bounds");
        return actions[actionId];
    }

    /**
     * Get sensor data by ID
     */
    function getSensorData(uint256 sensorDataId) external view returns (RobotSensorData memory) {
        require(sensorDataId < sensorData.length, "Sensor data ID out of bounds");
        return sensorData[sensorDataId];
    }

    /**
     * Get actions for a specific robot
     */
    function getActionsForRobot(string memory robotId) external view returns (uint256[] memory) {
        uint256[] memory robotActions = new uint256[](totalActions);
        uint256 count = 0;

        for (uint256 i = 0; i < actions.length; i++) {
            if (keccak256(bytes(actions[i].robotId)) == keccak256(bytes(robotId))) {
                robotActions[count] = i;
                count++;
            }
        }

        // Resize array to actual count
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = robotActions[i];
        }

        return result;
    }

    /**
     * Get sensor data for a specific robot
     */
    function getSensorDataForRobot(string memory robotId) external view returns (uint256[] memory) {
        uint256[] memory robotSensorData = new uint256[](totalSensorLogs);
        uint256 count = 0;

        for (uint256 i = 0; i < sensorData.length; i++) {
            if (keccak256(bytes(sensorData[i].robotId)) == keccak256(bytes(robotId))) {
                robotSensorData[count] = i;
                count++;
            }
        }

        // Resize array to actual count
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = robotSensorData[i];
        }

        return result;
    }

    /**
     * Get total number of actions
     */
    function getTotalActions() external view returns (uint256) {
        return totalActions;
    }

    /**
     * Get total number of sensor logs
     */
    function getTotalSensorLogs() external view returns (uint256) {
        return totalSensorLogs;
    }

    /**
     * Check if robot is registered
     */
    function isRobotRegistered(string memory robotId) external view returns (bool) {
        return registeredRobots[robotId];
    }

    /**
     * Get robot owner
     */
    function getRobotOwner(string memory robotId) external view returns (address) {
        return robotOwners[robotId];
    }

    /**
     * Transfer robot ownership
     */
    function transferRobotOwnership(string memory robotId, address newOwner) external onlyRobotOwner(robotId) {
        require(newOwner != address(0), "New owner cannot be zero address");
        robotOwners[robotId] = newOwner;
    }

    /**
     * Emergency function to update owner (only current owner can call)
     */
    function updateOwner(address newOwner) external onlyOwner {
        require(newOwner != address(0), "New owner cannot be zero address");
        owner = newOwner;
    }
}
