// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * RobotMarketplace - A smart contract for trading robot services and data
 * Enables decentralized marketplace for robotic services
 */

 // agung -> 0xeE685065447d65F4cC43F62Cd521849fbb90A922
 
contract RobotMarketplace {
    enum ServiceType {
        MOVEMENT,
        SENSOR_DATA,
        TASK_EXECUTION,
        MONITORING,
        CUSTOM
    }

    enum OrderStatus {
        PENDING,
        ACTIVE,
        COMPLETED,
        CANCELLED,
        DISPUTED
    }

    struct RobotService {
        string robotId;
        address owner;
        ServiceType serviceType;
        string description;
        uint256 pricePerUnit;
        string unit; // e.g., "per_hour", "per_task", "per_data_point"
        bool isActive;
        uint256 createdAt;
        string ipfsMetadata; // Additional service details stored on IPFS
    }

    struct Order {
        uint256 serviceId;
        address customer;
        uint256 quantity;
        uint256 totalPrice;
        OrderStatus status;
        uint256 createdAt;
        uint256 completedAt;
        string resultData;
        string ipfsResultHash;
    }

    // Events
    event ServiceCreated(
        uint256 indexed serviceId,
        string indexed robotId,
        address owner,
        ServiceType serviceType,
        uint256 pricePerUnit
    );

    event ServiceUpdated(
        uint256 indexed serviceId,
        bool isActive,
        uint256 pricePerUnit
    );

    event OrderCreated(
        uint256 indexed orderId,
        uint256 indexed serviceId,
        address customer,
        uint256 quantity,
        uint256 totalPrice
    );

    event OrderCompleted(
        uint256 indexed orderId,
        string resultData,
        string ipfsResultHash
    );

    event OrderCancelled(uint256 indexed orderId);

    event PaymentProcessed(
        uint256 indexed orderId,
        address from,
        address to,
        uint256 amount
    );

    // State variables
    mapping(uint256 => RobotService) public services;
    mapping(uint256 => Order) public orders;
    mapping(string => bool) public registeredRobots;
    mapping(string => address) public robotOwners;

    uint256 public nextServiceId = 1;
    uint256 public nextOrderId = 1;
    uint256 public totalServices;
    uint256 public totalOrders;

    address public owner;
    uint256 public platformFeePercentage = 5; // 5% platform fee
    uint256 public minimumOrderValue = 0.001 ether;

    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }

    modifier onlyRobotOwner(string memory robotId) {
        require(
            robotOwners[robotId] == msg.sender,
            "Only robot owner can manage this robot's services"
        );
        _;
    }

    modifier onlyRegisteredRobot(string memory robotId) {
        require(registeredRobots[robotId], "Robot not registered");
        _;
    }

    modifier validOrder(uint256 orderId) {
        require(orderId < nextOrderId, "Order does not exist");
        _;
    }

    modifier validService(uint256 serviceId) {
        require(serviceId < nextServiceId, "Service does not exist");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /**
     * Register a robot
     */
    function registerRobot(string memory robotId) external {
        require(!registeredRobots[robotId], "Robot already registered");
        
        robotOwners[robotId] = msg.sender;
        registeredRobots[robotId] = true;
    }

    /**
     * Create a new service
     */
    function createService(
        string memory robotId,
        ServiceType serviceType,
        string memory description,
        uint256 pricePerUnit,
        string memory unit,
        string memory ipfsMetadata
    ) external onlyRegisteredRobot(robotId) onlyRobotOwner(robotId) {
        require(pricePerUnit > 0, "Price must be greater than 0");
        
        RobotService memory newService = RobotService({
            robotId: robotId,
            owner: msg.sender,
            serviceType: serviceType,
            description: description,
            pricePerUnit: pricePerUnit,
            unit: unit,
            isActive: true,
            createdAt: block.timestamp,
            ipfsMetadata: ipfsMetadata
        });

        services[nextServiceId] = newService;
        
        emit ServiceCreated(
            nextServiceId,
            robotId,
            msg.sender,
            serviceType,
            pricePerUnit
        );

        nextServiceId++;
        totalServices++;
    }

    /**
     * Update service details
     */
    function updateService(
        uint256 serviceId,
        bool isActive,
        uint256 pricePerUnit
    ) external validService(serviceId) {
        RobotService storage service = services[serviceId];
        require(service.owner == msg.sender, "Only service owner can update");
        
        service.isActive = isActive;
        if (pricePerUnit > 0) {
            service.pricePerUnit = pricePerUnit;
        }

        emit ServiceUpdated(serviceId, isActive, pricePerUnit);
    }

    /**
     * Create an order for a service
     */
    function createOrder(
        uint256 serviceId,
        uint256 quantity
    ) external payable validService(serviceId) {
        RobotService storage service = services[serviceId];
        require(service.isActive, "Service is not active");
        require(quantity > 0, "Quantity must be greater than 0");

        uint256 totalPrice = service.pricePerUnit * quantity;
        require(totalPrice >= minimumOrderValue, "Order value below minimum");
        require(msg.value >= totalPrice, "Insufficient payment");

        Order memory newOrder = Order({
            serviceId: serviceId,
            customer: msg.sender,
            quantity: quantity,
            totalPrice: totalPrice,
            status: OrderStatus.PENDING,
            createdAt: block.timestamp,
            completedAt: 0,
            resultData: "",
            ipfsResultHash: ""
        });

        orders[nextOrderId] = newOrder;
        
        emit OrderCreated(
            nextOrderId,
            serviceId,
            msg.sender,
            quantity,
            totalPrice
        );

        nextOrderId++;
        totalOrders++;
    }

    /**
     * Complete an order (only service owner can call)
     */
    function completeOrder(
        uint256 orderId,
        string memory resultData,
        string memory ipfsResultHash
    ) external validOrder(orderId) {
        Order storage order = orders[orderId];
        RobotService storage service = services[order.serviceId];
        
        require(service.owner == msg.sender, "Only service owner can complete order");
        require(order.status == OrderStatus.PENDING, "Order not in pending status");

        order.status = OrderStatus.COMPLETED;
        order.completedAt = block.timestamp;
        order.resultData = resultData;
        order.ipfsResultHash = ipfsResultHash;

        // Process payment
        uint256 platformFee = (order.totalPrice * platformFeePercentage) / 100;
        uint256 serviceOwnerPayment = order.totalPrice - platformFee;

        // Transfer payment to service owner
        payable(service.owner).transfer(serviceOwnerPayment);
        
        // Transfer platform fee to contract owner
        payable(owner).transfer(platformFee);

        emit OrderCompleted(orderId, resultData, ipfsResultHash);
        emit PaymentProcessed(orderId, order.customer, service.owner, serviceOwnerPayment);
    }

    /**
     * Cancel an order (only customer can cancel pending orders)
     */
    function cancelOrder(uint256 orderId) external validOrder(orderId) {
        Order storage order = orders[orderId];
        require(order.customer == msg.sender, "Only customer can cancel order");
        require(order.status == OrderStatus.PENDING, "Can only cancel pending orders");

        order.status = OrderStatus.CANCELLED;

        // Refund payment
        payable(order.customer).transfer(order.totalPrice);

        emit OrderCancelled(orderId);
    }

    /**
     * Get service details
     */
    function getService(uint256 serviceId) external view validService(serviceId) returns (RobotService memory) {
        return services[serviceId];
    }

    /**
     * Get order details
     */
    function getOrder(uint256 orderId) external view validOrder(orderId) returns (Order memory) {
        return orders[orderId];
    }

    /**
     * Get services for a specific robot
     */
    function getServicesForRobot(string memory robotId) external view returns (uint256[] memory) {
        uint256[] memory robotServices = new uint256[](totalServices);
        uint256 count = 0;

        for (uint256 i = 1; i < nextServiceId; i++) {
            if (keccak256(bytes(services[i].robotId)) == keccak256(bytes(robotId))) {
                robotServices[count] = i;
                count++;
            }
        }

        // Resize array to actual count
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = robotServices[i];
        }

        return result;
    }

    /**
     * Get orders for a specific customer
     */
    function getOrdersForCustomer(address customer) external view returns (uint256[] memory) {
        uint256[] memory customerOrders = new uint256[](totalOrders);
        uint256 count = 0;

        for (uint256 i = 1; i < nextOrderId; i++) {
            if (orders[i].customer == customer) {
                customerOrders[count] = i;
                count++;
            }
        }

        // Resize array to actual count
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = customerOrders[i];
        }

        return result;
    }

    /**
     * Get active services
     */
    function getActiveServices() external view returns (uint256[] memory) {
        uint256[] memory activeServices = new uint256[](totalServices);
        uint256 count = 0;

        for (uint256 i = 1; i < nextServiceId; i++) {
            if (services[i].isActive) {
                activeServices[count] = i;
                count++;
            }
        }

        // Resize array to actual count
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = activeServices[i];
        }

        return result;
    }

    /**
     * Update platform fee (only owner)
     */
    function updatePlatformFee(uint256 newFeePercentage) external onlyOwner {
        require(newFeePercentage <= 100, "Fee percentage cannot exceed 100%");
        platformFeePercentage = newFeePercentage;
    }

    /**
     * Update minimum order value (only owner)
     */
    function updateMinimumOrderValue(uint256 newMinimum) external onlyOwner {
        minimumOrderValue = newMinimum;
    }

    /**
     * Emergency withdraw (only owner)
     */
    function emergencyWithdraw() external onlyOwner {
        payable(owner).transfer(address(this).balance);
    }

    /**
     * Get contract balance
     */
    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }

    /**
     * Get total statistics
     */
    function getStatistics() external view returns (
        uint256 _totalServices,
        uint256 _totalOrders,
        uint256 _totalVolume,
        uint256 _contractBalance
    ) {
        uint256 volume = 0;
        for (uint256 i = 1; i < nextOrderId; i++) {
            if (orders[i].status == OrderStatus.COMPLETED) {
                volume += orders[i].totalPrice;
            }
        }

        return (totalServices, totalOrders, volume, address(this).balance);
    }
}
