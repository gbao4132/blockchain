const express = require('express');
// THAY ĐỔI 1: Import trực tiếp các class cần thiết từ Ethers v6
const { ethers, JsonRpcProvider, Wallet, Contract } = require('ethers'); 
const mqtt = require('mqtt');
const cors = require('cors'); 

const app = express();
app.use(express.json());
app.use(cors()); // Cho phép React (ở port 3000) gọi API (ở port 3001)

const CONTRACT_ABI = [
	{
		"inputs": [],
		"stateMutability": "nonpayable",
		"type": "constructor"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": false,
				"internalType": "string",
				"name": "shipmentId",
				"type": "string"
			},
			{
				"indexed": false,
				"internalType": "int256",
				"name": "temp",
				"type": "int256"
			},
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "timestamp",
				"type": "uint256"
			}
		],
		"name": "ColdChainBroken",
		"type": "event"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": false,
				"internalType": "string",
				"name": "shipmentId",
				"type": "string"
			},
			{
				"indexed": false,
				"internalType": "int256",
				"name": "temp",
				"type": "int256"
			},
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "humidity",
				"type": "uint256"
			},
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "timestamp",
				"type": "uint256"
			}
		],
		"name": "DataRecorded",
		"type": "event"
	},
	{
		"inputs": [
			{
				"internalType": "string",
				"name": "_shipmentId",
				"type": "string"
			}
		],
		"name": "getReadings",
		"outputs": [
			{
				"components": [
					{
						"internalType": "int256",
						"name": "temperature",
						"type": "int256"
					},
					{
						"internalType": "uint256",
						"name": "humidity",
						"type": "uint256"
					},
					{
						"internalType": "uint256",
						"name": "timestamp",
						"type": "uint256"
					}
				],
				"internalType": "struct ColdChainMonitor.Reading[]",
				"name": "",
				"type": "tuple[]"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "oracle",
		"outputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "string",
				"name": "_shipmentId",
				"type": "string"
			},
			{
				"internalType": "int256",
				"name": "_temp",
				"type": "int256"
			},
			{
				"internalType": "uint256",
				"name": "_humidity",
				"type": "uint256"
			}
		],
		"name": "recordData",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "string",
				"name": "",
				"type": "string"
			},
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"name": "shipmentReadings",
		"outputs": [
			{
				"internalType": "int256",
				"name": "temperature",
				"type": "int256"
			},
			{
				"internalType": "uint256",
				"name": "humidity",
				"type": "uint256"
			},
			{
				"internalType": "uint256",
				"name": "timestamp",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	}
];

const CONTRACT_ADDRESS = "0x0dA546B3C7c06cF6a8b8daa35e21e90E68DCd6c3";
const ORACLE_PRIVATE_KEY = "0x9baa0fc660597f5de38c1ed3fb09242f0949488147c80a8f9951cd50a10b5697";

// Kết nối đến Ganache
const PROVIDER_URL = "http://127.0.0.1:7545"; 

const provider = new JsonRpcProvider(PROVIDER_URL);
const wallet = new Wallet(ORACLE_PRIVATE_KEY, provider);
const contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, wallet);

console.log("Đã kết nối với Ganache và Smart Contract.");

// --- Cấu hình MQTT (Lắng nghe IoT) ---
const MQTT_BROKER = 'mqtt://broker.hivemq.com';
const MQTT_TOPIC = 'iot/coldchain/data/+'; // Dấu '+' là wildcard, lắng nghe mọi lô hàng

console.log(`Đang kết nối tới MQTT Broker: ${MQTT_BROKER}`);
const mqttClient = mqtt.connect(MQTT_BROKER);

mqttClient.on('connect', () => {
    console.log('Kết nối MQTT Broker thành công!');
    mqttClient.subscribe(MQTT_TOPIC, (err) => {
        if (!err) {
            console.log(`Đã đăng ký nhận tin từ topic: ${MQTT_TOPIC}`);
        }
    });
});

// Khi nhận được tin từ IoT...
mqttClient.on('message', async (topic, message) => {
    try {
        // topic = "iot/coldchain/data/a-123"
        const shipmentId = topic.split('/')[3]; 
        const data = JSON.parse(message.toString());

        const temp = Math.round(data.temp);
        const humidity = Math.round(data.humidity);

        console.log(`[MQTT] Nhận dữ liệu cho ${shipmentId}: Temp=${temp}, Hum=${humidity}`);

       
        const tx = await contract.recordData(shipmentId, temp, humidity);
        await tx.wait();

        console.log(`[Blockchain] Ghi dữ liệu của ${shipmentId} thành công. Hash: ${tx.hash}`);

    } catch (error) {
        console.error('[MQTT] Lỗi khi xử lý tin nhắn và ghi blockchain:', error);
    }
});


// --- Cấu hình API (Phục vụ React) ---

// API để React gọi và lấy lịch sử
app.get('/api/history/:shipmentId', async (req, res) => {
    try {
        // Tự động xóa dấu cách và chuyển về chữ thường
        const shipmentId = req.params.shipmentId.trim().toLowerCase();

        // Gọi hàm getReadings (khớp với ABI)
        const readings = await contract.getReadings(shipmentId);
        
        const formattedReadings = readings.map(r => ({
            temperature: Number(r.temperature),
            humidity: Number(r.humidity),
            timestamp: new Date(Number(r.timestamp) * 1000).toLocaleString("vi-VN")
        }));
        
        res.json(formattedReadings);
    } catch (error) {
        // Xử lý lỗi nếu mảng rỗng (Ethers v6)
        if (error.code === 'BAD_DATA') {
            console.log(`[API] Lô hàng ${req.params.shipmentId} chưa có dữ liệu, trả về mảng rỗng.`);
            res.json([]); // Trả về mảng rỗng
        } else {
            console.error("Lỗi khi đọc lịch sử:", error);
            res.status(500).send("Lỗi phía server");
        }
    }
});

const PORT = 3001;
app.listen(PORT, () => {
    console.log(`Server Oracle (Node.js) đang chạy tại http://localhost:${PORT}`);
});