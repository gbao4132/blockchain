import React from "react";
import "./Home.css";
// Import component dashboard mới của bạn
import ColdChainDashboard from "./ColdChainDashboard";

const Home = () => {
  return (
    // Chúng ta sẽ thay thế toàn bộ nội dung cũ
    // bằng component dashboard
    <ColdChainDashboard />
  );
};

export default Home;