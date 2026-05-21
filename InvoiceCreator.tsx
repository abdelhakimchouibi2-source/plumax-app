import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import SalesInvoices from './pages/SalesInvoices';
import Devis from './pages/Devis';
import BonLivraison from './pages/BonLivraison';
import PurchaseInvoices from './pages/PurchaseInvoices';
import Clients from './pages/Clients';
import Suppliers from './pages/Suppliers';
import TVACalculator from './pages/TVACalculator';
import Reports from './pages/Reports';
import AIAssistant from './pages/AIAssistant';
import Settings from './pages/Settings';
import Login from './pages/Login';
import { DataProvider } from './context/DataContext';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('plumax_auth') === 'true';
  });

  const handleLogin = () => {
    localStorage.setItem('plumax_auth', 'true');
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('plumax_auth');
    setIsAuthenticated(false);
  };

  return (
    <DataProvider>
      <Router>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#1a1a2e',
              color: '#fff',
              border: '1px solid #ff6b35',
            },
          }}
        />
        <Routes>
          {!isAuthenticated ? (
            <>
              <Route path="/login" element={<Login onLogin={handleLogin} />} />
              <Route path="*" element={<Navigate to="/login" replace />} />
            </>
          ) : (
            <Route path="/" element={<Layout onLogout={handleLogout} />}>
              <Route index element={<Dashboard />} />
              <Route path="sales-invoices" element={<SalesInvoices />} />
              <Route path="devis" element={<Devis />} />
              <Route path="bon-livraison" element={<BonLivraison />} />
              <Route path="purchase-invoices" element={<PurchaseInvoices />} />
              <Route path="clients" element={<Clients />} />
              <Route path="suppliers" element={<Suppliers />} />
              <Route path="tva-calculator" element={<TVACalculator />} />
              <Route path="reports" element={<Reports />} />
              <Route path="ai-assistant" element={<AIAssistant />} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          )}
        </Routes>
      </Router>
    </DataProvider>
  );
}

export default App;
