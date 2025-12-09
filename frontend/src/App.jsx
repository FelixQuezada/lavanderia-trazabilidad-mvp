import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import RegistrarGuia from './pages/RegistrarGuia';
import ConsultarGuia from './pages/ConsultarGuia';
import Clusters from './pages/Clusters';
import Layout from './components/Layout';

// Componente para proteger rutas
const ProtectedRoute = ({ children }) => {
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? children : <Navigate to="/login" />;
};

function App() {
    return (
        <AuthProvider>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route
                    path="/"
                    element={
                        <ProtectedRoute>
                            <Layout />
                        </ProtectedRoute>
                    }
                >
                    <Route index element={<Navigate to="/dashboard" replace />} />
                    <Route path="dashboard" element={<Dashboard />} />
                    <Route path="registrar" element={<RegistrarGuia />} />
                    <Route path="consultar" element={<ConsultarGuia />} />
                    <Route path="clusters" element={<Clusters />} />
                </Route>
            </Routes>
        </AuthProvider>
    );
}

export default App;

