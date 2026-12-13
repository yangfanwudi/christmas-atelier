import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { TopNav } from './components/TopNav';
import { SnowfallOverlay } from './components/SnowfallOverlay';
import { HomePage } from './pages/HomePage';
import { TreeLandingPage } from './pages/TreeLandingPage';
import { TreeRoomPage } from './pages/TreeRoomPage';
import { SnowGlobePage } from './pages/SnowGlobePage';
import { RisoStudioPage } from './pages/RisoStudioPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="relative min-h-screen bg-[#0d211a] pb-16 text-[#faf3e6] md:pb-0">
        <SnowfallOverlay intensity="calm" goldDust />
        <TopNav />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/tree" element={<TreeLandingPage />} />
          <Route path="/tree/:id" element={<TreeRoomPage />} />
          <Route path="/globe" element={<SnowGlobePage />} />
          <Route path="/riso" element={<RisoStudioPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
