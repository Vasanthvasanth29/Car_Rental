import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import CarManagement from './components/CarManagement';
import BookingManagement from './components/BookingManagement';
import Sidebar from './components/Sidebar';
import AddCustomer from './components/AddCustomer';
import BookingPage from './components/AddBooking';
import PrintTemplate from './components/PrintTemplate';
import FinalSummary from './components/FinalSummary';
import ForgotPassword from './components/ForgotPassword';

function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(
        sessionStorage.getItem('isLoggedIn') === 'true'
    );

    useEffect(() => {
        const checkAuth = () => {
            setIsAuthenticated(sessionStorage.getItem('isLoggedIn') === 'true');
        };

        window.addEventListener('storage', checkAuth);
        return () => window.removeEventListener('storage', checkAuth);
    }, []);

    const logout = () => {
        sessionStorage.removeItem('user');
        sessionStorage.removeItem('tenant_id');
        sessionStorage.removeItem('isLoggedIn');
        sessionStorage.removeItem('user_id');
        setIsAuthenticated(false);
    };

    const handleLogin = () => {
        setIsAuthenticated(true);
    };

    return (
        // ✅ 1. ADDED basename="/car" HERE
        <Router basename="/car">
            <div className="app">
                <Routes>
                    {/* ✅ Always accessible routes */}
                    <Route
                        path="/reset-password"
                        element={
                            <ForgotPassword 
                                onBackToLogin={() => {
                                    setIsAuthenticated(false);
                                    window.location.href = '/car/login';
                                }} 
                            />
                        }
                    />

                    {!isAuthenticated ? (
                        <>
                            <Route path="/" element={<Login onLogin={handleLogin} />} />
                            <Route path="/login" element={<Login onLogin={handleLogin} />} />
                            <Route path="*" element={<Navigate to="/login" replace />} />
                        </>
                    ) : (
                        <>
                            <Route path="/print/:type/:id" element={<PrintTemplate />} />
                            <Route path="*" element={
                                <div className="admin-layout">
                                    <Sidebar onLogout={logout} />
                                    <main className="main-content">
                                        <Routes>
                                            <Route path="/" element={<Navigate to="/dashboard" replace />} />
                                            <Route path="/dashboard" element={<Dashboard />} />
                                            <Route path="/cars" element={<CarManagement />} />
                                            <Route path="/bookings" element={<BookingManagement />} />
                                            <Route path="/AddCustomer" element={<AddCustomer />} />
                                            <Route path="/AddBooking" element={<BookingPage />} />
                                            <Route path="/final-payment-summary/:id" element={<FinalSummary />} />
                                            <Route path="*" element={<Navigate to="/dashboard" replace />} />
                                        </Routes>
                                    </main>
                                </div>
                            } />
                        </>
                    )}
                </Routes>
            </div>
        </Router>
    );
}

export default App;