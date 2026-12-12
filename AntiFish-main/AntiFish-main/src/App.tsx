import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './App.css';
import Layout from './components/layout/Layout';
import Home from './pages/Home';
import CheckScam from './pages/CheckScam';
import ScamTracker from './pages/ScamTracker';
import Awareness from './pages/Awareness';

function App() {
  return (
    <Router basename="/ZooZone">
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/check" element={<CheckScam />} />
          <Route path="/tracker" element={<ScamTracker />} />
          <Route path="/awareness" element={<Awareness />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
