// 1. Import thêm 'useCallback'
import React, { useState, useEffect, useCallback } from 'react';

function ColdChainDashboard() {
    const [shipmentId, setShipmentId] = useState("a-123"); // (Giữ nguyên chữ thường)
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // 2. "Bọc" hàm fetchHistory bằng useCallback
    //    Nó chỉ tạo lại hàm này khi 'shipmentId' thay đổi
    const fetchHistory = useCallback(async () => {
        if (!shipmentId) {
            setError("Vui lòng nhập ID lô hàng.");
            setHistory([]);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`http://localhost:3001/api/history/${shipmentId}`);
            
            if (!response.ok) {
                throw new Error(`Lỗi HTTP: ${response.status}`);
            }
            const data = await response.json();
            setHistory(data);
        } catch (err) {
            console.error("Lỗi khi tải lịch sử:", err);
            setError("Không thể tải dữ liệu. Đảm bảo server Node.js đang chạy và đúng ID lô hàng.");
            setHistory([]);
        } finally {
            setLoading(false);
        }
    }, [shipmentId]); // <-- Thêm [shipmentId] vào đây

    // Chạy lần đầu và tự động cập nhật mỗi 10 giây
    useEffect(() => {
        fetchHistory(); // Chạy lần đầu
        const interval = setInterval(fetchHistory, 10000); // Cập nhật mỗi 10 giây
        return () => clearInterval(interval); // Dọn dẹp
    
    // 3. Thay [shipmentId] bằng [fetchHistory]
    }, [fetchHistory]); // <-- Sửa ở đây

    return (
        <div style={{ padding: '20px', maxWidth: '900px', margin: 'auto', backgroundColor: '#f9f9f9', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            <h2 style={{ color: '#333', textAlign: 'center' }}>📈 Dashboard Giám sát Chuỗi Lạnh</h2>
            
            <div style={{ marginBottom: '20px', textAlign: 'center' }}>
                <label htmlFor="shipmentId" style={{ marginRight: '10px', fontSize: '1.1em' }}>ID Lô Hàng:</label>
                <input 
                    id="shipmentId"
                    type="text" 
                    value={shipmentId} 
                    onChange={(e) => setShipmentId(e.target.value.trim().toLowerCase())} // (Giữ nguyên .trim().toLowerCase())
                    placeholder="Ví dụ: a-123 hoặc b-456"
                    style={{ padding: '8px', border: '1px solid #ccc', borderRadius: '4px', width: '200px' }}
                />
            </div>

            {loading && <p style={{ textAlign: 'center', color: '#007bff' }}>Đang tải dữ liệu mới...</p>}
            {error && <p style={{ color: 'red', textAlign: 'center' }}>{error}</p>}

            <h3>Lịch sử Nhiệt độ & Độ ẩm (10 bản ghi mới nhất):</h3>
            {history.length === 0 && !loading && !error && <p style={{ textAlign: 'center', color: '#666' }}>Chưa có dữ liệu cho lô hàng này.</p>}
            
            <ul style={{ listStyleType: 'none', padding: '0' }}>
                {history.slice(-10).reverse().map((reading, index) => (
                    <li 
                        key={index} 
                        style={{ 
                            padding: '10px 15px', 
                            margin: '8px 0', 
                            borderLeft: `5px solid ${reading.temperature > -5 ? '#dc3545' : '#28a745'}`,
                            backgroundColor: '#fff', 
                            borderRadius: '4px', 
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }}
                    >
                        <div>
                            <strong style={{ color: '#555' }}>{reading.timestamp}:</strong> 
                            <span style={{ marginLeft: '15px' }}>Nhiệt độ: <span style={{ fontWeight: 'bold', color: reading.temperature > -5 ? '#dc3545' : '#28a745' }}>{reading.temperature}°C</span></span>, 
                            <span style={{ marginLeft: '15px' }}>Độ ẩm: {reading.humidity}%</span>
                        </div>
                        {reading.temperature > -5 && 
                            <span style={{ color: '#dc3545', fontWeight: 'bold', fontSize: '0.9em' }}>⚠️ CẢNH BÁO VI PHẠM!</span>
                        }
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default ColdChainDashboard;