import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Login from './pages/Login';
import CRM from './pages/CRM';
import Dashboard from './pages/Dashboard';
import Navigation from './components/Navigation';

const PrivateRoute = ({ children }) => {
  const isAuthenticated = sessionStorage.getItem('auth_token') === 'true';
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navigation />
      <main className="app-page" style={{ flex: 1 }}>
        {children}
      </main>
    </div>
  );
};

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/crm" element={<PrivateRoute><CRM /></PrivateRoute>} />
      <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/crm" replace />} />
    </Routes>
  );
}

export default App;
