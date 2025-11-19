// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Hợp đồng này giám sát chuỗi lạnh
contract ColdChainMonitor {
    
    // Địa chỉ của server Node.js (oracle) sẽ được phép ghi dữ liệu
    address public oracle;

    // Cấu trúc để lưu một bản ghi
    struct Reading {
        int temperature; // Nhiệt độ (có thể là số âm)
        uint humidity;
        uint timestamp;
    }

    // Map từ ID lô hàng (ví dụ: "A-123") đến mảng các bản ghi
    mapping(string => Reading[]) public shipmentReadings;

    // Sự kiện (Event) để frontend có thể lắng nghe (nâng cao)
    event DataRecorded(string shipmentId, int temp, uint humidity, uint timestamp);
    event ColdChainBroken(string shipmentId, int temp, uint timestamp);

    // Ngưỡng nhiệt độ vi phạm (ví dụ: -5°C)
    int constant MAX_TEMP_ALLOWED = -5;

    // Chỉ cho phép 'oracle' (Node.js server) gọi hàm
    modifier onlyOracle() {
        require(msg.sender == oracle, "Only the oracle can call this function");
        _;
    }

    // Khi deploy, gán địa chỉ của người deploy (chính là server) làm oracle
    constructor() {
        oracle = msg.sender;
    }

    /**
     * @dev Hàm này được server Node.js (Oracle) gọi
     */
    function recordData(string memory _shipmentId, int _temp, uint _humidity) public onlyOracle {
        uint _timestamp = block.timestamp; // Lấy thời gian của blockchain
        
        // Thêm bản ghi mới
        shipmentReadings[_shipmentId].push(Reading(_temp, _humidity, _timestamp));

        // Phát sự kiện
        emit DataRecorded(_shipmentId, _temp, _humidity, _timestamp);

        // Kiểm tra vi phạm
        if (_temp > MAX_TEMP_ALLOWED) {
            emit ColdChainBroken(_shipmentId, _temp, _timestamp);
        }
    }

    /**
     * @dev Hàm này được React (thông qua Node.js) gọi để đọc lịch sử
     */
    function getReadings(string memory _shipmentId) public view returns (Reading[] memory) {
        return shipmentReadings[_shipmentId];
    }
}