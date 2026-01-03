import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { WalletProvider } from './contexts/WalletContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Home from './pages/Home';
import Marketplace from './pages/Marketplace';
import Dashboard from './pages/Dashboard';
import Retire from './pages/Retire';
import Login from './pages/Login';
import Register from './pages/Register';
import Admin from './pages/Admin';
import Issuer from './pages/Issuer';
import Verifier from './pages/Verifier';
import RoleApplication from './pages/RoleApplication';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <WalletProvider>
        <Router>
          <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

            {/* Protected Routes */}
            <Route path="/marketplace" element={
              <ProtectedRoute>
                <Marketplace />
              </ProtectedRoute>
            } />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/retire" element={
              <ProtectedRoute>
                <Retire />
              </ProtectedRoute>
            } />
            <Route path="/admin" element={
              <ProtectedRoute>
                <Admin />
              </ProtectedRoute>
            } />
            <Route path="/issuer" element={
              <ProtectedRoute>
                <Issuer />
              </ProtectedRoute>
            } />
            <Route path="/verifier" element={
              <ProtectedRoute>
                <Verifier />
              </ProtectedRoute>
            } />
            <Route path="/partner-application" element={
              <ProtectedRoute>
                <RoleApplication />
              </ProtectedRoute>
            } />
            </Routes>
          </Layout>
        </Router>
      </WalletProvider>
    </AuthProvider>
  );
};

export default App;
