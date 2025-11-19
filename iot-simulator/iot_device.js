const mqtt = require('mqtt');

// --- Cấu hình thiết bị ---
const MQTT_BROKER = 'mqtt://broker.hivemq.com'; // Phải giống hệt server
const SEND_INTERVAL = 10000; // Gửi dữ liệu mỗi 10 giây

// --- Thiết bị 1 ---
const DEVICE_1_ID = "a-123";
const DEVICE_1_TOPIC = `iot/coldchain/data/${DEVICE_1_ID}`;
let currentTemp1 = -18.0; // Nhiệt độ khởi điểm

// --- Thiết bị 2 ---
const DEVICE_2_ID = "b-456";
const DEVICE_2_TOPIC = `iot/coldchain/data/${DEVICE_2_ID}`;
let currentTemp2 = -20.0; // Nhiệt độ khởi điểm

function getRealisticData(currentTemp) {
    let newTemp = currentTemp + (Math.random() - 0.5); 
    // Giả lập 10% khả năng "hỏng" (nhiệt độ tăng vọt)
    if (Math.random() < 0.1) {
        newTemp = -3.0; // VI PHẠM
    } else if (newTemp > -5) {
        newTemp = -15.0; // Reset về nhiệt độ an toàn
    }

    const humidity = 75 + (Math.random() * 5); // 75.0 -> 80.0

    return {
        temp: Math.round(newTemp * 10) / 10, // 
        humidity: Math.round(humidity * 10) / 10
    };
}

console.log("[Simulator] Đang khởi động...");
const client = mqtt.connect(MQTT_BROKER);

client.on('connect', () => {
    console.log("[Simulator] Đã kết nối MQTT Broker.");

    setInterval(() => {
        const data = getRealisticData(currentTemp1);
        currentTemp1 = data.temp; // Cập nhật temp cho lần sau
        const message = JSON.stringify(data);

        client.publish(DEVICE_1_TOPIC, message, () => {
            console.log(`[Thiết bị ${DEVICE_1_ID}] Đã gửi: ${message}`);
        });
    }, SEND_INTERVAL);

    // Chạy Thiết bị 2 
    setTimeout(() => {
        setInterval(() => {
            const data = getRealisticData(currentTemp2);
            currentTemp2 = data.temp; // Cập nhật temp cho lần sau
            const message = JSON.stringify(data);

            client.publish(DEVICE_2_TOPIC, message, () => {
                console.log(`[Thiết bị ${DEVICE_2_ID}] Đã gửi: ${message}`);
            });
        }, SEND_INTERVAL);
    }, 5000); // Chờ 5 giây
});