import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Layout.css';

const Layout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = [
        { path: '/dashboard', label: '📊 Dashboard', icon: '📊' },
        { path: '/registrar', label: '➕ Registrar Guía', icon: '➕' },
        { path: '/consultar', label: '🔍 Consultar Guía', icon: '🔍' },
        { path: '/clusters', label: '🎯 Clusters', icon: '🎯' }
    ];

    return (
        <div className="app-container">
            <header className="header">
                <div className="header-content">
                    <h1>🧺 Sistema de Trazabilidad Lavandería</h1>
                    <p className="subtitle">WET CLEANING PERÚ S.A.C.</p>
                </div>
                <div className="user-info">
                    <span>👤 {user?.username || 'Usuario'}</span>
                    <span className="role-badge">{user?.rol || 'operario'}</span>
                    <button onClick={handleLogout} className="btn-logout">
                        Salir
                    </button>
                </div>
            </header>

            <nav className="navbar">
                {navItems.map((item) => (
                    <button
                        key={item.path}
                        className={`nav-btn ${location.pathname === item.path ? 'active' : ''}`}
                        onClick={() => navigate(item.path)}
                    >
                        {item.label}
                    </button>
                ))}
            </nav>

            <main className="main-content">
                <Outlet />
            </main>

            <footer className="footer">
                <p>Sistema de Gestión Inteligente - Trazabilidad Lavandería | MVP Demo</p>
            </footer>
        </div>
    );
};

export default Layout;

