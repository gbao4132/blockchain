import './App.css';
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Home from "./components/Home.js";
import ResponsiveAppBar from "./components/ResponsiveAppBar.js"; 
function App() {

  return (
    <div className="app">
      <div id="routes">
      <BrowserRouter>
        <ResponsiveAppBar/> 
        
        <Routes>
          <Route path="/" element={<Home/>} />
          <Route path="/home" element={<Navigate replace to="/" />} />
        </Routes>
      </BrowserRouter>
      </div>
    </div>
  );
}

export default App;