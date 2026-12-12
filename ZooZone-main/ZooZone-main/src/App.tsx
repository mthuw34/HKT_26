import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import Layout from './components/layout/Layout';
import Home from './pages/Home';
import CheckScam from './pages/CheckScam';
import ScamTracker from './pages/ScamTracker';
import Awareness from './pages/Awareness';
import Assistant from './pages/Assistant';
import QRGuard from './pages/QRGuard';
import CartoonGame from './pages/CartoonGame';
import { SHOW_SCAM_TRACKER } from './lib/features';

function App() {
  return (
    <Router basename="/ZooZone">
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/check" element={<CheckScam />} />
          <Route path="/qr-guard" element={<QRGuard />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/tracker" element={SHOW_SCAM_TRACKER ? <ScamTracker /> : <Navigate to="/" replace />} />
          <Route path="/awareness" element={<Awareness />} />
          <Route path="/game" element={<CartoonGame />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
