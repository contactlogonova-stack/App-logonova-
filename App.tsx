import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import Missions from './pages/Missions';
import PublicPayment from './pages/PublicPayment';

// Placeholder for Payments page
const PaymentsList = () => (
    <div className="p-8">
        <h1 className="text-2xl font-bold">Historique des Paiements</h1>
        <p className="text-gray-500">Liste complète de toutes les transactions et factures.</p>
        <div className="mt-4 p-4 bg-white rounded shadow text-sm text-gray-600">
            Cette section est connectée à Firestore via FirebaseService.
        </div>
    </div>
);

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/payment/:id" element={<PublicPayment />} />

          {/* Admin Protected Routes */}
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/clients" element={<ProtectedRoute><Clients /></ProtectedRoute>} />
          <Route path="/missions" element={<ProtectedRoute><Missions /></ProtectedRoute>} />
          <Route path="/payments" element={<ProtectedRoute><PaymentsList /></ProtectedRoute>} />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;