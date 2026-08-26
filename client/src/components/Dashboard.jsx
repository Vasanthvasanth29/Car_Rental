// Dashboard component compiling revenue stats, active trips count, WhatsApp notification shortcuts, and inventory highlights.
import React, { useState, useEffect } from 'react';
import api from '../api';
import {
    Car, CalendarCheck, DollarSign, Send, MessageSquare, Users, Award, TrendingUp, TrendingDown, Search, Check, X
} from 'lucide-react';

const getMediaUrl = (path) => {
    if (!path) return '';
    if (typeof path === 'string' && (path.includes('127.0.0.1:5000') || path.includes('localhost:5000'))) {
        path = path.replace(/127\.0\.0\.1:5000|localhost:5000/g, 'localhost:5004');
    }
    if (path.startsWith('http') || path.startsWith('data:') || path.startsWith('blob:')) return path;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `http://localhost:5004${cleanPath}`;
};

// ─── WhatsApp message templates ────────────────────────────────────────────────
const TEMPLATE_OFFERS = {
    'Offers': '10%',
    'Summer Special Offer': 'Summer Special 20%',
    'Weekend Discount': 'Weekend Special 15%',
    'Referral Bonus': 'Referral Bonus of AED 500',
    'General Reminder': 'Exclusive 5%',
    'Loyalty Rewards': 'Loyalty Club 25%',
    'Festival Offer': 'Festive Special 30%'
};

const getMessageText = (template, customerName) => {
    const offerValue = TEMPLATE_OFFERS[template] || '10%';
    const name = customerName || '{Customer Name}';
    return `Hi ${name},\n\nEnjoy exclusive discounts on your next car rental booking. Claim your ${offerValue} today!\n\nThank you for choosing our service.`;
};

// ─── WhatsApp Logo SVG ──────────────────────────────────────────────────────────
const WhatsAppLogo = ({ size = 18 }) => (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="#25D366" style={{ display: 'inline-block' }}>
        <path d="M12.031 2c-5.514 0-9.988 4.478-9.988 9.997 0 1.763.459 3.486 1.332 5.006L2 22l5.163-1.354c1.474.805 3.128 1.228 4.864 1.228 5.516 0 9.99-4.478 9.99-9.996C22.017 6.478 17.545 2 12.031 2zm0 18.286c-1.492 0-2.955-.401-4.23-1.16l-.303-.18-3.144.824.84-3.064-.197-.314c-.832-1.326-1.272-2.868-1.272-4.468 0-4.526 3.689-8.211 8.225-8.211 2.192 0 4.254.855 5.805 2.408 1.551 1.554 2.404 3.62 2.403 5.803 0 4.527-3.69 8.212-8.226 8.212zm4.516-6.177c-.247-.124-1.464-.722-1.692-.806-.228-.083-.394-.124-.56.124-.165.247-.641.806-.785.97-.145.165-.29.185-.537.062-.247-.125-1.045-.385-1.99-1.23-.736-.656-1.233-1.467-1.378-1.714-.144-.247-.015-.381.109-.504.112-.11.247-.29.37-.435.124-.145.165-.248.248-.413.082-.165.04-.31-.02-.435-.062-.124-.56-1.348-.767-1.849-.2-.486-.403-.42-.56-.428h-.479c-.166 0-.435.062-.662.31-.228.247-.868.847-.868 2.064 0 1.217.888 2.392.987 2.527.1.135 1.747 2.668 4.233 3.738.591.255 1.053.407 1.413.522.595.188 1.136.162 1.564.098.477-.071 1.464-.598 1.67-1.176.207-.578.207-1.074.145-1.176-.062-.102-.227-.164-.475-.288z" />
    </svg>
);

// ─── Multi Customer Dropdown Component ──────────────────────────────────────────
const MultiCustomerDropdown = ({ customers, selectedIds, onChange, placeholder, icon, direction = 'up' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const dropdownRef = React.useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const filteredCustomers = customers.filter(c => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (c.name || '').toLowerCase().includes(q) || (c.mobile || '').includes(q);
    });

    const isAllSelected = customers.length > 0 && selectedIds.length === customers.length;

    const handleToggleAll = () => {
        if (isAllSelected) {
            onChange([]);
        } else {
            onChange(customers.map(c => c.id));
        }
    };

    const handleToggleOne = (id) => {
        const strId = String(id);
        if (selectedIds.map(String).includes(strId)) {
            onChange(selectedIds.filter(i => String(i) !== strId));
        } else {
            onChange([...selectedIds, id]);
        }
    };

    let triggerLabel = placeholder;
    if (selectedIds.length === 0) {
        triggerLabel = placeholder;
    } else if (isAllSelected) {
        triggerLabel = `All Customers (${customers.length})`;
    } else if (selectedIds.length === 1) {
        const cust = customers.find(c => String(c.id) === String(selectedIds[0]));
        triggerLabel = cust ? `${cust.mobile} (${cust.name})` : `1 Customer Selected`;
    } else {
        triggerLabel = `${selectedIds.length} Customers Selected`;
    }

    return (
        <div className="position-relative w-100" ref={dropdownRef}>
            <div
                className="w-100 text-truncate d-flex align-items-center justify-content-between dropdown-trigger"
                style={{
                    height: '42px',
                    paddingLeft: icon ? '38px' : '16px',
                    paddingRight: '16px',
                    cursor: 'pointer',
                    userSelect: 'none',
                    border: `1px solid ${isOpen || isHovered ? 'rgba(168, 85, 247, 0.4)' : 'rgba(255,255,255,0.08)'}`,
                    borderRadius: '10px',
                    background: isOpen ? 'rgba(168, 85, 247, 0.05)' : 'rgba(255,255,255,0.03)',
                    position: 'relative',
                    transition: 'all 0.2s ease',
                    boxShadow: isOpen ? '0 0 0 3px rgba(168, 85, 247, 0.15)' : 'none'
                }}
                onClick={() => setIsOpen(!isOpen)}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            >
                {icon && (
                    <span className="position-absolute start-0 top-50 translate-middle-y d-flex align-items-center" style={{ zIndex: 10, paddingLeft: '14px', color: isOpen ? '#c084fc' : '#94a3b8', transition: 'color 0.2s ease' }}>
                        {icon}
                    </span>
                )}
                <span style={{ color: selectedIds.length > 0 ? '#f1f5f9' : '#64748b', fontSize: '13.5px', fontWeight: selectedIds.length > 0 ? '500' : '400' }}>
                    {triggerLabel}
                </span>
                <span style={{
                    transform: isOpen ? 'rotate(180deg)' : 'rotate(0)',
                    transition: '0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    fontSize: '10px',
                    color: isOpen ? '#c084fc' : '#64748b'
                }}>
                    ▼
                </span>
            </div>

            {isOpen && (
                <div
                    className="position-absolute w-100 shadow-lg dropdown-menu-elegant"
                    style={{
                        ...(direction === 'up'
                            ? { bottom: '100%', marginBottom: '8px' }
                            : { top: '100%', marginTop: '8px' }),
                        left: 0,
                        background: 'rgba(15, 23, 42, 0.96)',
                        backdropFilter: 'blur(16px)',
                        WebkitBackdropFilter: 'blur(16px)',
                        border: '1px solid rgba(168, 85, 247, 0.3)',
                        borderRadius: '12px',
                        zIndex: 9999,
                        width: '100%',
                        maxHeight: '300px',
                        display: 'flex',
                        flexDirection: 'column',
                        padding: '8px',
                        boxShadow: '0 12px 30px -5px rgba(0, 0, 0, 0.7)',
                        animation: direction === 'up' ? 'slideUpFade 0.2s cubic-bezier(0.4, 0, 0.2, 1)' : 'slideDownFade 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                >
                    {/* Search & Actions Bar */}
                    <div style={{ marginBottom: '6px', paddingBottom: '6px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                        <div className="position-relative mb-2">
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search customer by name or phone..."
                                style={{
                                    width: '100%',
                                    background: 'rgba(255,255,255,0.05)',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    borderRadius: '6px',
                                    padding: '5px 8px 5px 26px',
                                    fontSize: '11.5px',
                                    color: '#f8fafc',
                                    outline: 'none'
                                }}
                            />
                            <Search size={12} style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                        </div>
                        <div className="d-flex justify-content-between align-items-center px-1">
                            <button
                                type="button"
                                onClick={handleToggleAll}
                                style={{
                                    background: 'rgba(168, 85, 247, 0.12)',
                                    border: '1px solid rgba(168, 85, 247, 0.3)',
                                    color: '#c084fc',
                                    borderRadius: '5px',
                                    padding: '2px 8px',
                                    fontSize: '10.5px',
                                    fontWeight: '600',
                                    cursor: 'pointer'
                                }}
                            >
                                {isAllSelected ? 'Deselect All' : 'Select All'}
                            </button>
                            <span style={{ fontSize: '10.5px', color: '#94a3b8' }}>
                                {selectedIds.length} / {customers.length} selected
                            </span>
                        </div>
                    </div>

                    {/* Customer List */}
                    <div style={{ overflowY: 'auto', flex: 1, maxHeight: '200px' }}>
                        {filteredCustomers.length === 0 ? (
                            <div style={{ padding: '12px 16px', color: '#64748b', fontSize: '12px', textAlign: 'center' }}>
                                No matching customers found
                            </div>
                        ) : (
                            filteredCustomers.map((cust) => {
                                const isChecked = selectedIds.map(String).includes(String(cust.id));
                                return (
                                    <div
                                        key={cust.id}
                                        onClick={() => handleToggleOne(cust.id)}
                                        style={{
                                            padding: '7px 10px',
                                            cursor: 'pointer',
                                            fontSize: '12.5px',
                                            color: isChecked ? '#ffffff' : '#cbd5e1',
                                            background: isChecked ? 'rgba(168, 85, 247, 0.15)' : 'transparent',
                                            borderRadius: '6px',
                                            marginBottom: '2px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '10px',
                                            transition: 'all 0.15s ease'
                                        }}
                                        onMouseEnter={e => {
                                            if (!isChecked) e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                                        }}
                                        onMouseLeave={e => {
                                            if (!isChecked) e.currentTarget.style.background = 'transparent';
                                        }}
                                    >
                                        <div style={{
                                            width: '16px',
                                            height: '16px',
                                            borderRadius: '4px',
                                            border: `1.5px solid ${isChecked ? '#a855f7' : '#64748b'}`,
                                            background: isChecked ? '#a855f7' : 'transparent',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0
                                        }}>
                                            {isChecked && <Check size={12} color="#ffffff" strokeWidth={3} />}
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                            <span style={{ fontWeight: isChecked ? '600' : '400', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {cust.name}
                                            </span>
                                            <span style={{ fontSize: '10px', color: '#64748b' }}>
                                                {cust.mobile}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

// ─── Custom Dropdown component ──────────────────────────────────────────────────
const CustomDropdown = ({ options, value, onChange, placeholder, icon, direction = 'down' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const dropdownRef = React.useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const selectedOption = options.find(opt => String(opt.value) === String(value));

    return (
        <div className="position-relative w-100" ref={dropdownRef}>
            <div
                className="w-100 text-truncate d-flex align-items-center justify-content-between dropdown-trigger"
                style={{
                    height: '42px',
                    paddingLeft: icon ? '38px' : '16px',
                    paddingRight: '16px',
                    cursor: 'pointer',
                    userSelect: 'none',
                    border: `1px solid ${isOpen || isHovered ? 'rgba(168, 85, 247, 0.4)' : 'rgba(255,255,255,0.08)'}`,
                    borderRadius: '10px',
                    background: isOpen ? 'rgba(168, 85, 247, 0.05)' : 'rgba(255,255,255,0.03)',
                    position: 'relative',
                    transition: 'all 0.2s ease',
                    boxShadow: isOpen ? '0 0 0 3px rgba(168, 85, 247, 0.15)' : 'none'
                }}
                onClick={() => setIsOpen(!isOpen)}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            >
                {icon && (
                    <span className="position-absolute start-0 top-50 translate-middle-y d-flex align-items-center" style={{ zIndex: 10, paddingLeft: '14px', color: isOpen ? '#c084fc' : '#94a3b8', transition: 'color 0.2s ease' }}>
                        {icon}
                    </span>
                )}
                <span style={{ color: selectedOption ? '#f1f5f9' : '#64748b', fontSize: '13.5px', fontWeight: selectedOption ? '500' : '400' }}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <span style={{
                    transform: isOpen ? 'rotate(180deg)' : 'rotate(0)',
                    transition: '0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    fontSize: '10px',
                    color: isOpen ? '#c084fc' : '#64748b'
                }}>
                    ▼
                </span>
            </div>

            {isOpen && (
                <div
                    className="position-absolute w-100 shadow-lg dropdown-menu-elegant"
                    style={{
                        ...(direction === 'up'
                            ? { bottom: '100%', marginBottom: '8px' }
                            : { top: '100%', marginTop: '8px' }),
                        left: 0,
                        background: 'rgba(15, 23, 42, 0.95)',
                        backdropFilter: 'blur(16px)',
                        WebkitBackdropFilter: 'blur(16px)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        borderRadius: '12px',
                        zIndex: 9999,
                        maxHeight: '220px',
                        overflowY: 'auto',
                        padding: '6px',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                        animation: direction === 'up' ? 'slideUpFade 0.2s cubic-bezier(0.4, 0, 0.2, 1)' : 'slideDownFade 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                >
                    {options.length === 0 ? (
                        <div style={{ padding: '12px 16px', color: '#64748b', fontSize: '13px', textAlign: 'center' }}>No options available</div>
                    ) : (
                        options.map((opt, index) => {
                            const isSelected = String(value) === String(opt.value);
                            return (
                                <div
                                    key={index}
                                    style={{
                                        padding: '10px 14px',
                                        cursor: 'pointer',
                                        fontSize: '13.5px',
                                        fontWeight: isSelected ? '600' : '400',
                                        color: isSelected ? '#ffffff' : '#cbd5e1',
                                        background: isSelected ? 'rgba(168, 85, 247, 0.2)' : 'transparent',
                                        borderRadius: '8px',
                                        marginBottom: '2px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        transition: 'all 0.15s ease'
                                    }}
                                    onMouseEnter={e => {
                                        if (!isSelected) {
                                            e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                                            e.currentTarget.style.color = '#f8fafc';
                                        }
                                    }}
                                    onMouseLeave={e => {
                                        if (!isSelected) {
                                            e.currentTarget.style.background = 'transparent';
                                            e.currentTarget.style.color = '#cbd5e1';
                                        }
                                    }}
                                    onClick={() => { onChange(opt.value); setIsOpen(false); }}
                                >
                                    <span>{opt.label}</span>
                                    {isSelected && <span style={{ color: '#c084fc', fontSize: '14px' }}>✓</span>}
                                </div>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
};

// ─── Main Dashboard Component ───────────────────────────────────────────────────
const Dashboard = () => {
    const [stats, setStats] = useState({
        totalCars: 0,
        activeRentals: 0,
        totalRevenue: 0,
        availableVehicles: 0,
        reservedCars: 0,
        confirmedCars: 0,
        returnsToday: 0,
        reservedToday: 0,
        revenueBookings: 0,
        revenuePeriod: 'All Time',
        utilizationPct: 0
    });

    const [statusData, setStatusData] = useState([]);
    const [bookingsChartData, setBookingsChartData] = useState([]);
    const [revenueChartData, setRevenueChartData] = useState([]);
    const [bookingFilter, setBookingFilter] = useState('week');
    const [revenueFilter, setRevenueFilter] = useState(() => localStorage.getItem('dashboard_revenueFilter') || 'week');
    useEffect(() => { localStorage.setItem('dashboard_revenueFilter', revenueFilter); }, [revenueFilter]);
    const [categoryUtilization, setCategoryUtilization] = useState([]);
    const [recentActivity, setRecentActivity] = useState([]);
    const [topVehicles, setTopVehicles] = useState([]);
    const [recentBookings, setRecentBookings] = useState([]);
    const [availableCarsList, setAvailableCarsList] = useState([]);
    const [fleetIndex, setFleetIndex] = useState(0);
    const [fleetHovered, setFleetHovered] = useState(false);
    const [fleetFading, setFleetFading] = useState(false);
    const [hoveredDot, setHoveredDot] = useState(null);

    // ── New Feature States ──────────────────────────────────────────────────────
    const [customersList, setCustomersList] = useState([]);
    const [topCustomers, setTopCustomers] = useState([]);
    const [selectedTemplate, setSelectedTemplate] = useState('Offers');
    const [messageText, setMessageText] = useState('');
    const [selectedCustomerIds, setSelectedCustomerIds] = useState([]);
    const [sendQueueModal, setSendQueueModal] = useState(false);
    const [queueList, setQueueList] = useState([]);
    const [sentSet, setSentSet] = useState(new Set());
    const [activeSendIndex, setActiveSendIndex] = useState(0);
    const [monthlyOverview, setMonthlyOverview] = useState({
        newBookings: { count: 0, change: 0, isUp: true },
        completedRentals: { count: 0, change: 0, isUp: true },
        cancelledBookings: { count: 0, change: 0, isUp: false },
        newCustomers: { count: 0, change: 0, isUp: true }
    });
    const [monthLabel, setMonthLabel] = useState('This Month');
    // alerts
    const [alerts, setAlerts] = useState([]);
    const [alertFilter, setAlertFilter] = useState(() => localStorage.getItem('dashboard_alertFilter') || 'all');
    useEffect(() => { localStorage.setItem('dashboard_alertFilter', alertFilter); }, [alertFilter]);
    const [reservedCarsList, setReservedCarsList] = useState([]);
    const [showReservedModal, setShowReservedModal] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const carsRes = await api.get('/cars');
                const bookingsRes = await api.get('/bookings');
                const customersRes = await api.get('/customers');
                // alerts
                const alertsRes = await api.get('/cars/alerts');
                setAlerts(alertsRes.data.alerts || []);
                console.log('Alerts fetched:', alertsRes.data.alerts);

                const cars = carsRes.data || [];
                const bookings = bookingsRes.data.bookings || [];
                const customers = customersRes.data || [];

                setCustomersList(customers);

                // 1. KPI Stats - Today's active date calculations
                const todayStart = new Date();
                todayStart.setHours(0, 0, 0, 0);
                const todayEnd = new Date();
                todayEnd.setHours(23, 59, 59, 999);

                const confirmedBookings = bookings.filter(b => {
                    const s = (b.status || '').toLowerCase();
                    return s === 'booked' || s === 'confirmed' || s === 'pending';
                });

                // Active rentals are bookings that are currently active TODAY (start_date <= today && end_date >= today)
                const activeRentalsList = confirmedBookings.filter(b => {
                    if (!b.start_date || !b.end_date) return true;
                    const start = new Date(b.start_date);
                    const end = new Date(b.end_date);
                    return start <= todayEnd && end >= todayStart;
                });

                // Car IDs currently reserved/rented today
                const reservedCarIdsToday = new Set(activeRentalsList.map(b => String(b.car_id)).filter(Boolean));
                cars.forEach(c => {
                    const s = (c.status || '').toLowerCase();
                    if (s === 'booked' || s === 'rented' || s === 'reserved') {
                        reservedCarIdsToday.add(String(c.id));
                    }
                });

                // Available cars TODAY (not active today & not in maintenance)
                const availableCarsToday = cars.filter(c => {
                    const s = (c.status || '').toLowerCase();
                    if (s === 'maintenance' || s === 'out_of_service') return false;
                    return !reservedCarIdsToday.has(String(c.id));
                });

                // Existing Reserved cars TODAY
                const reservedCarsToday = cars.filter(c => reservedCarIdsToday.has(String(c.id)));

                const activeCarIdsCount = reservedCarIdsToday.size;
                const completedBookings = bookings.filter(b => b.status?.toLowerCase() === 'completed');
                const revenue = completedBookings.reduce((acc, b) => acc + parseFloat(b.total_price || 0), 0);

                let revenuePeriod = 'All Time';
                if (completedBookings.length > 0) {
                    const validDates = completedBookings.map(b => new Date(b.created_at || b.start_date || b.end_date)).filter(d => !isNaN(d.getTime()));
                    if (validDates.length > 0) {
                        const minDate = new Date(Math.min(...validDates));
                        const maxDate = new Date(Math.max(...validDates));
                        if (minDate.getFullYear() === maxDate.getFullYear() && minDate.getMonth() === maxDate.getMonth()) {
                            revenuePeriod = minDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
                        } else {
                            revenuePeriod = `${minDate.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })} - ${maxDate.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })}`;
                        }
                    }
                }

                const todayStr = new Date().toLocaleDateString('en-CA');
                const returnsToday = confirmedBookings.filter(b => {
                    if (!b.end_date) return false;
                    return new Date(b.end_date).toLocaleDateString('en-CA') === todayStr;
                }).length;
                const reservedToday = confirmedBookings.filter(b => {
                    if (!b.start_date) return false;
                    return new Date(b.start_date).toLocaleDateString('en-CA') === todayStr;
                }).length;
                const utilizationPct = cars.length > 0
                    ? Math.round(((cars.length - availableCarsToday.length) / cars.length) * 100)
                    : 0;

                setStats({
                    totalCars: cars.length,
                    activeRentals: activeCarIdsCount,
                    totalRevenue: revenue,
                    availableVehicles: availableCarsToday.length,
                    reservedCars: reservedCarsToday.length,
                    confirmedCars: confirmedBookings.length,
                    returnsToday,
                    reservedToday,
                    revenueBookings: completedBookings.length,
                    revenuePeriod,
                    utilizationPct
                });

                // Available Cars List for Today
                const availableCarsData = availableCarsToday.map(car => {
                    const carBookings = bookings.filter(b => String(b.car_id) === String(car.id));
                    const lastBooking = carBookings
                        .filter(b => b.end_date)
                        .sort((a, b) => new Date(b.end_date) - new Date(a.end_date))[0];
                    const daysSinceLastRental = lastBooking
                        ? Math.floor((new Date() - new Date(lastBooking.end_date)) / (1000 * 60 * 60 * 24))
                        : null;
                    return { ...car, totalBookings: carBookings.length, daysSinceLastRental };
                });
                setAvailableCarsList(availableCarsData);

                // Detailed Existing Reserved Cars List with active booking info
                const reservedCarsData = reservedCarsToday.map(car => {
                    const activeBooking = activeRentalsList.find(b => String(b.car_id) === String(car.id)) ||
                        bookings.filter(b => String(b.car_id) === String(car.id)).sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))[0];
                    return {
                        ...car,
                        activeBooking
                    };
                });
                setReservedCarsList(reservedCarsData);

                // 2. Booking Status Distribution (Donut)
                const ALL_STATUSES = [
                    { key: 'booked', label: 'booked', color: '#22c55e' },
                    { key: 'pending', label: 'Pending', color: '#eab308' },
                    { key: 'completed', label: 'Completed', color: '#a855f7' },
                    { key: 'cancelled', label: 'Cancelled', color: '#ef4444' },
                ];
                const rawCounts = {};
                bookings.forEach(b => {
                    const key = (b.status || 'unknown').toLowerCase().replace('_', '-');
                    rawCounts[key] = (rawCounts[key] || 0) + 1;
                });
                const total = bookings.length || 1;
                const knownKeys = ALL_STATUSES.map(s => s.key);
                const statusArray = ALL_STATUSES.map(s => ({
                    label: s.label,
                    count: rawCounts[s.key] || 0,
                    pct: Math.round(((rawCounts[s.key] || 0) / total) * 100),
                    color: s.color
                }));
                Object.keys(rawCounts).forEach(key => {
                    if (!knownKeys.includes(key)) {
                        statusArray.push({
                            label: key.charAt(0).toUpperCase() + key.slice(1),
                            count: rawCounts[key],
                            pct: Math.round((rawCounts[key] / total) * 100),
                            color: '#64748b'
                        });
                    }
                });
                setStatusData(statusArray);

                // 3. Category Utilization
                const catCounts = {};
                cars.forEach(c => {
                    const cat = c.category || 'Other';
                    if (!catCounts[cat]) catCounts[cat] = { total: 0, active: 0 };
                    catCounts[cat].total++;
                    if (c.status?.toLowerCase() !== 'available') catCounts[cat].active++;
                });
                const catArray = Object.keys(catCounts).map(key => ({
                    label: key,
                    pct: Math.round((catCounts[key].active / catCounts[key].total) * 100) || 0
                }));
                setCategoryUtilization(catArray);

                // 4. Top Vehicles from backend
                const topVehiclesRes = await api.get('/bookings/stats/top-vehicles');
                setTopVehicles(topVehiclesRes.data.topVehicles || []);

                // 5. Recent Bookings
                const sortedBookings = [...bookings].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
                const enrichedBookings = sortedBookings.slice(0, 5).map(b => {
                    const car = cars.find(c => String(c.id) === String(b.car_id));
                    return { ...b, carName: car ? `${car.make} ${car.model}` : `Car #${b.car_id}` };
                });
                setRecentBookings(enrichedBookings);

                // 6. Recent Activity (derived)
                const activities = sortedBookings.slice(0, 6).map((b, i) => {
                    const car = cars.find(c => String(c.id) === String(b.car_id));
                    const carName = car ? `${car.make} ${car.model}` : `Car #${b.car_id}`;
                    const s = (b.status || '').toLowerCase().replace('_', '-');
                    let action = "New booking created for";
                    let color = "#64748b";
                    if (s === 'booked') { action = "Booking booked for"; color = "#22c55e"; }
                    if (s === 'pending') { action = "Pending request for"; color = "#eab308"; }
                    if (s === 'completed') { action = "Booking completed for"; color = "#a855f7"; }
                    if (s === 'cancelled') { action = "Booking cancelled for"; color = "#ef4444"; }
                    return {
                        id: b.id || i,
                        text: `${action} ${carName}`,
                        subtext: `Customer ID: ${b.cus_id}`,
                        time: new Date(b.created_at || b.start_date || new Date()).toLocaleDateString(),
                        color
                    };
                });
                setRecentActivity(activities);

                // 7. ── Top Rental Customers aggregation ──────────────────────────
                const customerMap = {};
                customers.forEach(c => {
                    customerMap[c.cus_id] = {
                        id: c.cus_id,
                        name: c.full_name || 'N/A',
                        mobile: c.mobile || 'N/A',
                        totalBookings: 0,
                        booked: 0,
                        completed: 0,
                        totalSpent: 0,
                        lastRentalDate: null
                    };
                });
                bookings.forEach(b => {
                    const cusId = b.cus_id;
                    if (!cusId) return;
                    if (!customerMap[cusId]) {
                        customerMap[cusId] = {
                            id: cusId,
                            name: b.customer_name || 'Unknown Customer',
                            mobile: b.customer_phone || b.mobile || 'N/A',
                            totalBookings: 0,
                            booked: 0,
                            completed: 0,
                            totalSpent: 0,
                            lastRentalDate: null
                        };
                    }
                    customerMap[cusId].totalBookings += 1;
                    const st = b.status?.toLowerCase();
                    if (st === 'booked' || st === 'confirmed') customerMap[cusId].booked += 1;
                    if (b.status?.toLowerCase() === 'completed') customerMap[cusId].completed += 1;
                    customerMap[cusId].totalSpent += parseFloat(b.total_price || 0);
                    const bDate = b.start_date || b.created_at;
                    if (bDate) {
                        const parsed = new Date(bDate);
                        if (!customerMap[cusId].lastRentalDate || parsed > new Date(customerMap[cusId].lastRentalDate)) {
                            customerMap[cusId].lastRentalDate = bDate;
                        }
                    }
                });
                const aggregated = Object.values(customerMap)
                    .filter(c => c.totalBookings > 0)
                    .sort((a, b) => b.totalBookings - a.totalBookings)
                    .slice(0, 10)
                    .map(c => ({
                        ...c,
                        lastRentalDate: c.lastRentalDate
                            ? new Date(c.lastRentalDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                            : 'N/A'
                    }));
                setTopCustomers(aggregated);

                // 8. ── Monthly Overview stats ───────────────────────────────────
                // Find the latest month that has actual booking data (not just the current calendar month)
                const getChange = (cur, prev) => {
                    if (prev === 0) return cur > 0 ? 100 : 0;
                    return Math.round(((cur - prev) / prev) * 100 * 10) / 10;
                };

                // Determine the latest month/year that has any bookings
                let latestMonth, latestYear;
                if (bookings.length > 0) {
                    const latestDate = bookings.reduce((latest, b) => {
                        const d = new Date(b.created_at || b.start_date);
                        return (!latest || d > latest) ? d : latest;
                    }, null);
                    latestMonth = latestDate.getMonth();
                    latestYear = latestDate.getFullYear();
                } else {
                    const now = new Date();
                    latestMonth = now.getMonth();
                    latestYear = now.getFullYear();
                }
                const prevMonth = latestMonth === 0 ? 11 : latestMonth - 1;
                const prevMonthYear = latestMonth === 0 ? latestYear - 1 : latestYear;

                // Label: e.g. "Mar 2026"
                const labelDate = new Date(latestYear, latestMonth, 1);
                const mLabel = labelDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
                setMonthLabel(mLabel);

                const curMonthBookings = bookings.filter(b => {
                    const d = new Date(b.created_at || b.start_date);
                    return d.getMonth() === latestMonth && d.getFullYear() === latestYear;
                });
                const prevMonthBookings = bookings.filter(b => {
                    const d = new Date(b.created_at || b.start_date);
                    return d.getMonth() === prevMonth && d.getFullYear() === prevMonthYear;
                });
                const curCompleted = curMonthBookings.filter(b => b.status?.toLowerCase() === 'completed');
                const prevCompleted = prevMonthBookings.filter(b => b.status?.toLowerCase() === 'completed');
                const curCancelled = curMonthBookings.filter(b => b.status?.toLowerCase() === 'cancelled');
                const prevCancelled = prevMonthBookings.filter(b => b.status?.toLowerCase() === 'cancelled');
                const curCustomersList = customers.filter(c => {
                    const d = new Date(c.created_at || new Date());
                    return d.getMonth() === latestMonth && d.getFullYear() === latestYear;
                });
                const prevCustomersList = customers.filter(c => {
                    const d = new Date(c.created_at || new Date());
                    return d.getMonth() === prevMonth && d.getFullYear() === prevMonthYear;
                });
                setMonthlyOverview({
                    newBookings: {
                        count: curMonthBookings.length,
                        change: getChange(curMonthBookings.length, prevMonthBookings.length),
                        isUp: curMonthBookings.length >= prevMonthBookings.length
                    },
                    completedRentals: {
                        count: curCompleted.length,
                        change: getChange(curCompleted.length, prevCompleted.length),
                        isUp: curCompleted.length >= prevCompleted.length
                    },
                    cancelledBookings: {
                        count: curCancelled.length,
                        change: Math.abs(getChange(curCancelled.length, prevCancelled.length)),
                        isUp: curCancelled.length < prevCancelled.length
                    },
                    newCustomers: {
                        count: curCustomersList.length,
                        change: getChange(curCustomersList.length, prevCustomersList.length),
                        isUp: curCustomersList.length >= prevCustomersList.length
                    }
                });

            } catch (err) {
                console.error('Error fetching dashboard stats', err);
            }
        };
        fetchData();
    }, []);

    // Auto-rotate fleet carousel
    useEffect(() => {
        if (availableCarsList.length <= 1 || fleetHovered) return;
        const timer = setInterval(() => {
            setFleetFading(true);
            setTimeout(() => {
                setFleetIndex(i => (i + 1) % availableCarsList.length);
                setFleetFading(false);
            }, 300);
        }, 4500);
        return () => clearInterval(timer);
    }, [availableCarsList.length, fleetHovered]);

    const goFleet = (idx) => {
        setFleetFading(true);
        setTimeout(() => {
            setFleetIndex((idx + availableCarsList.length) % availableCarsList.length);
            setFleetFading(false);
        }, 250);
    };

    // ── Chart filter helpers ────────────────────────────────────────────────────
    const FILTER_OPTIONS = [
        { value: 'week', label: 'Last 7 Days', days: 7 },
        { value: 'month', label: 'Last 30 Days', days: 30 },
        { value: 'year', label: 'Last 1 Year', days: 365 },
    ];

    const buildChartPoints = (rawStats, days) => {
        const today = new Date();
        const skeleton = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const isoDate = `${yyyy}-${mm}-${dd}`;
            let label;
            if (days <= 7) label = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
            else if (days <= 30) label = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
            else label = d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
            skeleton.push({ dateStr: label, isoDate, bCount: 0, rev: 0 });
        }
        rawStats.forEach(row => {
            const rowIso = (row.date || '').substring(0, 10);
            const match = skeleton.find(d => d.isoDate === rowIso);
            if (match) {
                match.bCount = parseInt(row.booking_count || 0);
                match.rev = parseFloat(row.revenue || 0);
            }
        });
        if (days > 30) {
            const monthly = {};
            skeleton.forEach(d => {
                if (!monthly[d.dateStr]) monthly[d.dateStr] = { dateStr: d.dateStr, bCount: 0, rev: 0 };
                monthly[d.dateStr].bCount += d.bCount;
                monthly[d.dateStr].rev += d.rev;
            });
            return Object.values(monthly);
        }
        return skeleton;
    };

    const fetchChartData = async (filter, setter) => {
        const opt = FILTER_OPTIONS.find(o => o.value === filter) || FILTER_OPTIONS[0];
        try {
            const res = await api.get(`/bookings/stats/daily?days=${opt.days}`);
            const data = buildChartPoints(res.data.stats || [], opt.days);
            setter(data);
        } catch (err) {
            console.error('Chart fetch error:', err);
        }
    };

    useEffect(() => { fetchChartData('week', setBookingsChartData); }, []);
    useEffect(() => { fetchChartData('week', setRevenueChartData); }, []);
    useEffect(() => { fetchChartData(bookingFilter, setBookingsChartData); }, [bookingFilter]);
    useEffect(() => { fetchChartData(revenueFilter, setRevenueChartData); }, [revenueFilter]);

    // ── Message panel helpers ────────────────────────────────────────────────────
    // Build deduplicated dropdown list (top customers first, then rest of customer list)
    const dropdownCustomers = [];
    const seenMobiles = new Set();
    topCustomers.forEach(c => {
        if (c.mobile && c.mobile !== 'N/A' && !seenMobiles.has(c.mobile)) {
            seenMobiles.add(c.mobile);
            dropdownCustomers.push(c);
        }
    });
    customersList.forEach(c => {
        if (c.mobile && !seenMobiles.has(c.mobile)) {
            seenMobiles.add(c.mobile);
            dropdownCustomers.push({ id: c.cus_id, name: c.full_name, mobile: c.mobile });
        }
    });

    useEffect(() => {
        if (dropdownCustomers.length > 0 && selectedCustomerIds.length === 0) {
            setSelectedCustomerIds([dropdownCustomers[0].id]);
        }
    }, [topCustomers, customersList]);

    const singleSelectedCust = selectedCustomerIds.length === 1
        ? dropdownCustomers.find(c => String(c.id) === String(selectedCustomerIds[0]))
        : null;

    useEffect(() => {
        const name = singleSelectedCust ? singleSelectedCust.name : '{Customer Name}';
        setMessageText(getMessageText(selectedTemplate, name));
    }, [selectedTemplate, selectedCustomerIds]);

    const handleSendMessage = () => {
        if (selectedCustomerIds.length === 0) {
            alert('Please select at least one customer.');
            return;
        }

        const selectedRecipients = dropdownCustomers.filter(c =>
            selectedCustomerIds.map(String).includes(String(c.id))
        );

        if (selectedRecipients.length === 0) {
            alert('No valid customer selected.');
            return;
        }

        const prepared = selectedRecipients.map(cust => {
            let personalizedText = messageText;
            if (personalizedText.includes('{Customer Name}')) {
                personalizedText = personalizedText.replace(/\{Customer Name\}/g, cust.name || 'Valued Customer');
            } else if (/^Hi\s+[^,\n]+,/i.test(personalizedText)) {
                personalizedText = personalizedText.replace(/^Hi\s+[^,\n]+,/i, `Hi ${cust.name || 'Valued Customer'},`);
            }
            const cleanPhone = (cust.mobile || '').replace(/\D/g, '');
            let formattedPhone = cleanPhone;
            if (cleanPhone.length === 10) {
                formattedPhone = '91' + cleanPhone;
            } else if (cleanPhone.length === 9) {
                formattedPhone = '971' + cleanPhone;
            }
            const encoded = encodeURIComponent(personalizedText);
            const waUrl = `https://web.whatsapp.com/send?phone=${formattedPhone}&text=${encoded}`;
            const apiUrl = `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encoded}`;
            return { id: cust.id, name: cust.name, mobile: cust.mobile, text: personalizedText, waUrl, apiUrl };
        });

        if (prepared.length === 1) {
            window.open(prepared[0].waUrl, '_blank');
        } else {
            setQueueList(prepared);
            setSentSet(new Set());
            setActiveSendIndex(0);
            setSendQueueModal(true);
        }
    };

    const handleSendNext = () => {
        const nextItem = queueList.find(item => !sentSet.has(item.id));
        if (!nextItem) {
            alert('All messages have been sent!');
            return;
        }

        window.open(nextItem.waUrl, '_blank');
        setSentSet(prev => {
            const next = new Set(prev);
            next.add(nextItem.id);
            return next;
        });
        setActiveSendIndex(prev => prev + 1);
    };

    const handleSendAll = () => {
        const unsent = queueList.filter(item => !sentSet.has(item.id));
        if (unsent.length === 0) {
            alert('All messages have already been sent!');
            return;
        }

        const newSentSet = new Set(sentSet);
        unsent.forEach(item => newSentSet.add(item.id));
        setSentSet(newSentSet);

        unsent.forEach((item, index) => {
            setTimeout(() => {
                window.open(item.waUrl, '_blank');
            }, index * 600);
        });
    };

    const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(val);


    // ── Donut chart helpers ──────────────────────────────────────────────────────
    let donutCurrentPct = 0;
    const activeStatuses = statusData.filter(s => s.count > 0);
    const donutSegments = activeStatuses.map((s, i) => {
        let pct = s.pct;
        if (i === activeStatuses.length - 1) pct = 100 - donutCurrentPct;
        const start = donutCurrentPct;
        donutCurrentPct += pct;
        return `${s.color} ${start}% ${donutCurrentPct}%`;
    });
    const donutConic = donutSegments.length > 0
        ? donutSegments.join(', ')
        : 'rgba(255,255,255,0.05) 0% 100%';

    // ── Line chart helpers ────────────────────────────────────────────────────────
    const maxB = Math.max(...bookingsChartData.map(d => d.bCount), 1);
    const n = revenueChartData.length;
    const maxR = Math.max(...revenueChartData.map(d => d.rev), 1);

    // Convert dataset into coordinate coordinates array
    const pointsList = revenueChartData.map((d, i) => ({
        x: n > 1 ? (i / (n - 1)) * 300 : 150,
        y: 100 - ((d.rev / maxR) * 100)
    }));

    // Function to calculate a smooth cubic bezier curve through points
    const getCurvePath = (pts) => {
        if (pts.length === 0) return '';
        if (pts.length === 1) return `M ${pts[0].x},${pts[0].y}`;
        let pathStr = `M ${pts[0].x},${pts[0].y}`;
        for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[i];
            const p1 = pts[i + 1];
            const cpX1 = p0.x + (p1.x - p0.x) / 2;
            const cpY1 = p0.y;
            const cpX2 = p0.x + (p1.x - p0.x) / 2;
            const cpY2 = p1.y;
            pathStr += ` C ${cpX1},${cpY1} ${cpX2},${cpY2} ${p1.x},${p1.y}`;
        }
        return pathStr;
    };

    const linePath = getCurvePath(pointsList);
    const fillPath = pointsList.length > 0 ? `${linePath} L 300,100 L 0,100 Z` : '';



    return (
        <div style={{ fontFamily: "'Inter', sans-serif" }}>





 <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

                .chart-dot-group { cursor: pointer; }
                .chart-dot-group:hover .chart-pulse-ring {
                    opacity: 0.75 !important;
                    r: 9px !important;
                }

                @keyframes fillSvgCircle { from { stroke-dashoffset: 251.327; } }
                .animate-svg-circle { animation: fillSvgCircle 1.2s cubic-bezier(0.4, 0, 0.2, 1) forwards; }

                @keyframes fillProgress { from { width: 0%; } }
                .animate-progress { animation: fillProgress 1s cubic-bezier(0.4, 0, 0.2, 1) forwards; }

                @keyframes pulseCenter {
                    0% { transform: scale(0.9); opacity: 0; }
                    100% { transform: scale(1); opacity: 1; }
                }
                .animate-center { animation: pulseCenter 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }

                @keyframes slideInUp {
                    from { opacity: 0; transform: translateY(16px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                @keyframes slideDownFade {
                    from { opacity: 0; transform: translateY(-8px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                @keyframes slideUpFade {
                    from { opacity: 0; transform: translateY(8px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
                @keyframes shimmerBar {
                    0%   { background-position: -200% 0; }
                    100% { background-position:  200% 0; }
                }
                @keyframes accentPulse {
                    0%, 100% { opacity: 0.7; }
                    50%       { opacity: 1; }
                }

                /* ── Dash Card ── */
                .dash-card {
                    background: linear-gradient(150deg, rgba(30,41,59,0.75) 0%, rgba(15,23,42,0.88) 100%);
                    border: 1px solid rgba(255,255,255,0.07);
                    border-radius: 16px;
                    padding: 22px;
                    height: 100%;
                    backdrop-filter: blur(20px);
                    -webkit-backdrop-filter: blur(20px);
                    box-shadow: 0 2px 0 0 rgba(255,255,255,0.04) inset, 0 6px 28px -4px rgba(0,0,0,0.35);
                    transition: transform 0.28s ease, box-shadow 0.28s ease, border-color 0.28s ease;
                    display: flex;
                    flex-direction: column;
                    animation: slideInUp 0.5s ease both;
                }
                .dash-card:hover {
                    border-color: rgba(168,85,247,0.22);
                    transform: translateY(-3px);
                    box-shadow: 0 2px 0 0 rgba(255,255,255,0.04) inset, 0 14px 40px -6px rgba(0,0,0,0.5), 0 0 0 1px rgba(168,85,247,0.12);
                }

                /* ── Section Header Divider ── */
                .section-label {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 16px;
                }
                .section-label::before {
                    content: '';
                    display: inline-block;
                    width: 3px;
                    height: 18px;
                    border-radius: 2px;
                    background: linear-gradient(180deg, #a855f7, #6366f1);
                    flex-shrink: 0;
                }

                /* ── KPI Icon Box ── */
                .kpi-icon-box {
                    width: 42px; height: 42px;
                    border-radius: 11px;
                    display: flex; align-items: center; justify-content: center;
                    flex-shrink: 0;
                }

                /* ── KPI micro spark line ── */
                .kpi-spark { opacity: 0.8; }

                /* ── Dash Table ── */
                .dash-table { width: 100%; border-collapse: collapse; }
                .dash-table thead tr {
                    background: rgba(255,255,255,0.025);
                    border-radius: 8px;
                }
                .dash-table th {
                    color: #64748b;
                    font-weight: 700;
                    font-size: 10px;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                    padding: 10px 12px;
                    border-bottom: 1px solid rgba(255,255,255,0.06);
                    text-align: left;
                    position: sticky;
                    top: 0;
                    background: #121929;
                    z-index: 2;
                }
                .dash-table th:first-child { border-radius: 8px 0 0 8px; padding-left: 16px; }
                .dash-table th:last-child  { border-radius: 0 8px 8px 0; }
                .dash-table td {
                    padding: 13px 12px;
                    border-bottom: 1px solid rgba(255,255,255,0.04);
                    vertical-align: middle;
                    color: #e2e8f0;
                    font-size: 13px;
                    font-weight: 500;
                }
                .dash-table td:first-child { padding-left: 16px; }
                .dash-table tr:last-child td { border-bottom: none; }
                .dash-table tbody tr { transition: background 0.15s; }
                .dash-table tbody tr:hover td { background: rgba(168,85,247,0.05); }

                /* ── Status Badges ── */
                .status-badge { padding: 3px 10px; border-radius: 20px; font-size: 10.5px; font-weight: 700; display: inline-block; white-space: nowrap; letter-spacing: 0.3px; }
                .status-booked { background: rgba(34,197,94,0.1);  color: #4ade80; border: 1px solid rgba(34,197,94,0.3); }
                .status-pending   { background: rgba(234,179,8,0.1);   color: #fbbf24; border: 1px solid rgba(234,179,8,0.3); }
                .status-cancelled { background: rgba(239,68,68,0.1);   color: #f87171; border: 1px solid rgba(239,68,68,0.3); }
                .status-completed { background: rgba(168,85,247,0.1);  color: #c084fc; border: 1px solid rgba(168,85,247,0.3); }

                /* ── Chart Select ── */
                .chart-select {
                    background: rgba(255,255,255,0.04);
                    border: 1px solid rgba(255,255,255,0.1);
                    color: #94a3b8;
                    font-size: 10px;
                    padding: 4px 22px 4px 8px;
                    border-radius: 7px;
                    cursor: pointer;
                    outline: none;
                    appearance: none;
                    -webkit-appearance: none;
                    max-width: 100px;
                    font-family: inherit;
                    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='5'%3E%3Cpath d='M0 0l4 5 4-5z' fill='%2394a3b8'/%3E%3C/svg%3E");
                    background-repeat: no-repeat;
                    background-position: right 6px center;
                    transition: border-color 0.2s, color 0.2s;
                }
                .chart-select:hover { border-color: rgba(168,85,247,0.4); color: #e2e8f0; }
                .chart-select option { background: #1e293b; }

                /* ── Communication Panel ── */
                .preview-card {
                    background: linear-gradient(135deg, rgba(99,102,241,0.06) 0%, rgba(139,92,246,0.04) 100%);
                    border: 1px solid rgba(139,92,246,0.2);
                    border-radius: 10px;
                    padding: 12px 14px;
                }
                .message-textarea {
                    background: rgba(255,255,255,0.03);
                    border: 1px solid rgba(255,255,255,0.08);
                    color: #e2e8f0;
                    border-radius: 9px;
                    padding: 10px 12px;
                    font-size: 12.5px;
                    line-height: 1.6;
                    resize: none;
                    width: 100%;
                    height: 100px;
                    margin-bottom: 2px;
                    font-family: inherit;
                    transition: border-color 0.2s, background 0.2s;
                }
                .message-textarea::placeholder { color: #475569; }
                .message-textarea:focus {
                    outline: none;
                    border-color: rgba(139,92,246,0.5);
                    background: rgba(139,92,246,0.04);
                    box-shadow: 0 0 0 3px rgba(139,92,246,0.1);
                }

                /* ── Monthly Overview mini-cards ── */
                .monthly-mini-card {
                    background: linear-gradient(150deg, rgba(30,41,59,0.75) 0%, rgba(15,23,42,0.88) 100%);
                    border: 1px solid rgba(255,255,255,0.07);
                    border-radius: 14px;
                    padding: 18px 20px;
                    flex: 1;
                    min-width: 0;
                    backdrop-filter: blur(20px);
                    box-shadow: 0 2px 0 0 rgba(255,255,255,0.04) inset, 0 6px 28px -4px rgba(0,0,0,0.3);
                    transition: transform 0.28s ease, box-shadow 0.28s ease;
                }
                .monthly-mini-card:hover {
                    transform: translateY(-3px);
                    box-shadow: 0 2px 0 0 rgba(255,255,255,0.04) inset, 0 14px 36px -6px rgba(0,0,0,0.45);
                }

                /* ── Top Customers row hover ── */
                .top-customer-row { transition: background 0.15s; }
                .top-customer-row:hover td { background: rgba(168,85,247,0.05); }

                /* ── Rank badge ── */
                .rank-badge {
                    width: 24px; height: 24px;
                    border-radius: 6px;
                    display: flex; align-items: center; justify-content: center;
                    font-size: 11px; font-weight: 800;
                    background: rgba(168,85,247,0.12);
                    color: #a855f7;
                    border: 1px solid rgba(168,85,247,0.2);
                }
                .rank-badge.gold   { background: rgba(251,191,36,0.12); color: #fbbf24; border-color: rgba(251,191,36,0.3); }
                .rank-badge.silver { background: rgba(148,163,184,0.12); color: #94a3b8; border-color: rgba(148,163,184,0.3); }
            /* ── Mobile Responsive Styles ── */

/* Tablet */
@media (max-width: 991.98px) {
    .row.g-4 > .col-md-3 {
        flex: 0 0 50%;
        max-width: 50%;
    }
    .dash-table th, .dash-table td {
        font-size: 11px;
        padding: 8px 8px;
    }
    .dash-table th:nth-child(5), .dash-table td:nth-child(5),
    .dash-table th:nth-child(6), .dash-table td:nth-child(6) {
        display: none;
    }
}

/* Mobile */
@media (max-width: 767.98px) {
    body, #root, .container {
        padding-left: 10px !important;
        padding-right: 10px !important;
    }
    .dash-card {
        padding: 14px !important;
        border-radius: 12px !important;
    }
    .row.g-4 > .col-md-3 {
        flex: 0 0 100%;
        max-width: 100%;
        margin-bottom: 12px;
    }
    .row.g-4 {
        gap: 0 !important;
    }
    .dash-card div[style*="font-size: 34px"] {
        font-size: 24px !important;
    }
    .monthly-mini-card {
        flex: 0 0 calc(50% - 8px) !important;
        padding: 12px 14px !important;
    }
    .monthly-mini-card div[style*="font-size: 30px"] {
        font-size: 22px !important;
    }
    .section-label span {
        font-size: 10px !important;
    }
    h2.fw-bold {
        font-size: 22px !important;
    }
    .row.g-4.mb-4 > .col-md-4 {
        flex: 0 0 100%;
        max-width: 100%;
        margin-bottom: 16px;
    }
    .dash-card .d-flex.align-items-center.justify-content-between {
        flex-direction: column !important;
        gap: 16px !important;
    }
    .dash-card div[style*="width: 130px"] {
        width: 100px !important;
        height: 100px !important;
    }
    .dash-card svg[width="130"] {
        width: 100px !important;
        height: 100px !important;
    }
    .col-md-4 .dash-card .d-flex.gap-14px {
        flex-wrap: wrap !important;
        justify-content: center !important;
    }
    .col-md-4 .dash-card div[style*="width: 90px"] {
        width: 70px !important;
        height: 55px !important;
    }
    .col-md-4 .dash-card div[style*="min-width: 72px"] {
        min-width: 60px !important;
    }
    .col-md-4 .dash-card .d-flex.flex-grow-1 {
        flex-direction: column !important;
    }
    .col-md-4 .dash-card .d-flex.pe-2 {
        flex-direction: row !important;
        width: 100% !important;
        padding: 0 0 4px 0 !important;
        justify-content: space-between !important;
    }
    .col-lg-8 .dash-card {
        padding: 12px !important;
    }
    .dash-table th:nth-child(4), .dash-table td:nth-child(4),
    .dash-table th:nth-child(7), .dash-table td:nth-child(7),
    .dash-table th:nth-child(8), .dash-table td:nth-child(8) {
        display: none !important;
    }
    .dash-table th, .dash-table td {
        font-size: 10px !important;
        padding: 6px 4px !important;
    }
    .dash-table td:first-child, .dash-table th:first-child {
        padding-left: 4px !important;
    }
    .col-lg-4 .dash-card {
        padding: 14px !important;
        min-height: auto !important;
    }
    .message-textarea {
        height: 70px !important;
        font-size: 12px !important;
    }
    .col-lg-4 .dash-card button[style*="linear-gradient"] {
        padding: 0 10px !important;
        font-size: 11px !important;
        height: 34px !important;
    }
    .dropdown-trigger {
        height: 36px !important;
        font-size: 12px !important;
    }
    .mb-5 div[style*="display: flex"] .d-flex.align-items-center {
        font-size: 9px !important;
        padding: 3px 8px !important;
    }
    .status-badge {
        font-size: 8px !important;
        padding: 2px 6px !important;
    }
    .rank-badge {
        width: 18px !important;
        height: 18px !important;
        font-size: 8px !important;
    }
}



 /* ── Mobile Responsive Styles ── */

/* Tablet */
@media (max-width: 991.98px) {
    .row.g-4 > .col-md-3 {
        flex: 0 0 50% !important;
        max-width: 50% !important;
        margin-bottom: 12px !important;
    }

    .dash-table th, .dash-table td {
        font-size: 10px !important;
        padding: 6px 6px !important;
    }

    /* Hide less important columns on tablet */
    .dash-table th:nth-child(5), .dash-table td:nth-child(5),
    .dash-table th:nth-child(6), .dash-table td:nth-child(6) {
        display: none !important;
    }

    /* Monthly cards - 2 columns */
    .monthly-mini-card {
        flex: 0 0 calc(50% - 8px) !important;
        padding: 14px 16px !important;
    }
}

/* Mobile */
@media (max-width: 767.98px) {
    /* Container padding */
    .container, .container-fluid {
        padding-left: 8px !important;
        padding-right: 8px !important;
    }

    /* Dash cards - full width */
    .dash-card {
        padding: 12px !important;
        border-radius: 10px !important;
        min-height: auto !important;
    }

    .row.g-4 > .col-md-3 {
        flex: 0 0 100% !important;
        max-width: 100% !important;
        margin-bottom: 10px !important;
    }

    .row.g-4 {
        gap: 0 !important;
    }

    /* KPI numbers smaller */
    .dash-card div[style*="font-size: 34px"] {
        font-size: 22px !important;
    }

    /* Monthly cards - 2 columns on mobile */
    .monthly-mini-card {
        flex: 0 0 calc(50% - 6px) !important;
        padding: 10px 12px !important;
        border-radius: 10px !important;
    }

    .monthly-mini-card div[style*="font-size: 30px"] {
        font-size: 20px !important;
    }

    .monthly-mini-card div[style*="font-size: 10.5px"] {
        font-size: 8px !important;
    }

    /* Section labels */
    .section-label {
        margin-bottom: 8px !important;
    }
    .section-label span {
        font-size: 9px !important;
    }

    /* Header */
    .mb-5 {
        padding-bottom: 12px !important;
        margin-bottom: 12px !important;
    }

    h2.fw-bold {
        font-size: 20px !important;
    }

    .mb-5 p {
        font-size: 11px !important;
    }

    .mb-5 div[style*="display: flex"][style*="gap: 10px"] .d-flex.align-items-center {
        font-size: 8px !important;
        padding: 2px 8px !important;
    }

    /* Analytics row - stack */
    .row.g-4.mb-4 > .col-md-4 {
        flex: 0 0 100% !important;
        max-width: 100% !important;
        margin-bottom: 12px !important;
    }

    /* Booking Status chart */
    .dash-card .d-flex.align-items-center.justify-content-between {
        flex-direction: column !important;
        gap: 12px !important;
    }

    .dash-card div[style*="width: 130px"] {
        width: 90px !important;
        height: 90px !important;
    }

    .dash-card svg[width="130"] {
        width: 90px !important;
        height: 90px !important;
    }

    .flex-grow-1.ps-4 {
        padding-left: 0 !important;
        width: 100% !important;
    }

    .flex-grow-1.ps-4 > div {
        font-size: 10px !important;
        padding: 1px 0 !important;
    }

    /* Fleet carousel */
    .col-md-4 .dash-card .d-flex.gap-14px {
        flex-wrap: wrap !important;
        justify-content: center !important;
        gap: 8px !important;
    }

    .col-md-4 .dash-card div[style*="width: 90px"] {
        width: 60px !important;
        height: 50px !important;
    }

    .col-md-4 .dash-card div[style*="min-width: 72px"] {
        min-width: 50px !important;
    }

    .col-md-4 .dash-card div[style*="min-width: 72px"] div[style*="font-size: 15px"] {
        font-size: 12px !important;
    }

    .col-md-4 .dash-card div[style*="min-width: 72px"] div[style*="font-size: 13px"] {
        font-size: 11px !important;
    }

    .col-md-4 .dash-card .fw-bold[style*="font-size: 14px"] {
        font-size: 12px !important;
    }

    /* Revenue chart */
    .col-md-4 .dash-card .d-flex.flex-grow-1 {
        flex-direction: column !important;
    }

    .col-md-4 .dash-card .d-flex.pe-2 {
        flex-direction: row !important;
        width: 100% !important;
        padding: 0 0 4px 0 !important;
        justify-content: space-between !important;
    }

    .col-md-4 .dash-card .d-flex.pe-2 span {
        font-size: 8px !important;
    }

    /* Top Customers table */
    .col-lg-8 .dash-card {
        padding: 10px !important;
    }

    .dash-table th, .dash-table td {
        font-size: 8px !important;
        padding: 4px 3px !important;
    }

    .dash-table td:first-child, .dash-table th:first-child {
        padding-left: 3px !important;
    }

    /* Hide columns on mobile */
    .dash-table th:nth-child(4), .dash-table td:nth-child(4),
    .dash-table th:nth-child(5), .dash-table td:nth-child(5),
    .dash-table th:nth-child(6), .dash-table td:nth-child(6),
    .dash-table th:nth-child(7), .dash-table td:nth-child(7),
    .dash-table th:nth-child(8), .dash-table td:nth-child(8) {
        display: none !important;
    }

    /* Show only rank, name, mobile on mobile */
    .dash-table th:nth-child(1), .dash-table td:nth-child(1),
    .dash-table th:nth-child(2), .dash-table td:nth-child(2),
    .dash-table th:nth-child(3), .dash-table td:nth-child(3) {
        display: table-cell !important;
    }

    .rank-badge {
        width: 16px !important;
        height: 16px !important;
        font-size: 7px !important;
    }

    .status-badge {
        font-size: 7px !important;
        padding: 1px 5px !important;
    }

    /* Communication panel */
    .col-lg-4 .dash-card {
        padding: 12px !important;
        min-height: auto !important;
    }

    .col-lg-4 .dash-card h5 {
        font-size: 13px !important;
    }

    .message-textarea {
        height: 60px !important;
        font-size: 11px !important;
        padding: 8px 10px !important;
    }

    .col-lg-4 .dash-card button[style*="linear-gradient"] {
        padding: 0 8px !important;
        font-size: 10px !important;
        height: 32px !important;
    }

    .preview-card {
        padding: 8px 10px !important;
    }

    .preview-card p {
        font-size: 10px !important;
    }

    /* Dropdown */
    .dropdown-trigger {
        height: 32px !important;
        font-size: 11px !important;
        padding-left: 12px !important;
        padding-right: 12px !important;
    }

    /* Custom dropdown items */
    .dropdown-menu-elegant > div {
        padding: 8px 12px !important;
        font-size: 12px !important;
    }

    .d-flex.gap-2 {
        gap: 4px !important;
    }

    /* Chart select */
    .chart-select {
        font-size: 8px !important;
        padding: 2px 16px 2px 6px !important;
        max-width: 80px !important;
    }
}

/* Very Small Phones */
@media (max-width: 420px) {
    .monthly-mini-card {
        flex: 0 0 100% !important;
        max-width: 100% !important;
    }

    .d-flex.gap-3.mb-4 {
        gap: 6px !important;
    }

    .dash-table th, .dash-table td {
        font-size: 7px !important;
        padding: 3px 2px !important;
    }

    h2.fw-bold {
        font-size: 16px !important;
    }

    .mb-5 p {
        font-size: 10px !important;
    }

    .mb-5 {
        padding-bottom: 8px !important;
        margin-bottom: 8px !important;
    }

    .dash-card {
        padding: 10px !important;
    }

    .dash-card div[style*="font-size: 34px"] {
        font-size: 18px !important;
    }

    .dash-card .d-flex.align-items-center.gap-3.mb-4 {
        gap: 6px !important;
        margin-bottom: 6px !important;
    }

    .dash-card .d-flex.align-items-center.gap-3.mb-4 span[style*="font-size: 12px"] {
        font-size: 9px !important;
    }

    .dash-card .d-flex.align-items-center.gap-3.mb-4 svg {
        width: 16px !important;
        height: 16px !important;
    }

    .d-flex.justify-content-between.align-items-center[style*="marginTop: auto"] {
        flex-direction: column !important;
        align-items: flex-start !important;
        gap: 4px !important;
    }

    .d-flex.justify-content-between.align-items-center[style*="marginTop: auto"] div {
        font-size: 9px !important;
    }

    .d-flex.justify-content-between.align-items-center[style*="marginTop: auto"] svg {
        width: 40px !important;
        height: 14px !important;
    }

    .section-label span {
        font-size: 8px !important;
    }
}

/* Landscape mobile */
@media (max-width: 767.98px) and (orientation: landscape) {
    .row.g-4 > .col-md-3 {
        flex: 0 0 50% !important;
        max-width: 50% !important;
    }

    .monthly-mini-card {
        flex: 0 0 calc(33.33% - 6px) !important;
    }

    .row.g-4.mb-4 > .col-md-4 {
        flex: 0 0 50% !important;
        max-width: 50% !important;
    }

    .dash-card .d-flex.align-items-center.justify-content-between {
        flex-direction: row !important;
        gap: 8px !important;
    }
}

/* Fix for top customers table on mobile - ensure it scrolls */
.table-responsive {
    overflow-x: auto !important;
    -webkit-overflow-scrolling: touch !important;
}

.table-responsive .dash-table {
    min-width: 300px !important;
}


/* Very Small Phones */
@media (max-width: 420px) {
    .monthly-mini-card {
        flex: 0 0 100% !important;
        max-width: 100% !important;
    }
    .dash-table th:nth-child(3), .dash-table td:nth-child(3) {
        display: none !important;
    }
    .dash-table th, .dash-table td {
        font-size: 9px !important;
        padding: 4px 3px !important;
    }
    h2.fw-bold {
        font-size: 18px !important;
    }
    .mb-5 p {
        font-size: 11px !important;
    }
}

/* Landscape mobile */
@media (max-width: 767.98px) and (orientation: landscape) {
    .row.g-4 > .col-md-3 {
        flex: 0 0 50%;
        max-width: 50%;
    }
    .monthly-mini-card {
        flex: 0 0 calc(33.33% - 8px) !important;
    }
}    .rank-badge.bronze { background: rgba(180,120,60,0.12);  color: #cd7c3a; border-color: rgba(180,120,60,0.3); }



            `}</style>




            {/* Top Header */}
            <div className="mb-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                        <div style={{ fontSize: '11px', color: '#7c3aed', fontWeight: '700', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ display: 'inline-block', width: '18px', height: '2px', background: 'linear-gradient(90deg, #7c3aed, #a855f7)', borderRadius: '2px' }}></span>
                            Fleet Management
                        </div>
                        <h2 className="fw-bold m-0" style={{ fontSize: '30px', background: 'linear-gradient(135deg, #f8fafc 0%, #c084fc 60%, #818cf8 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.8px', lineHeight: 1.1 }}>Dashboard Overview</h2>
                        <p style={{ color: '#64748b', fontSize: '13.5px', margin: '6px 0 0', fontWeight: 500 }}>Welcome back! Here's what's happening with your fleet today.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <div style={{ padding: '6px 14px', borderRadius: '20px', background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.25)', fontSize: '11px', color: '#4ade80', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4ade80', display: 'inline-block', boxShadow: '0 0 6px #4ade80', animation: 'accentPulse 2s ease-in-out infinite' }}></span>
                            Live Data
                        </div>
                    </div>
                </div>
            </div>

            {/* KPI Cards Row */}
            <div className="section-label mb-3"><span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: '600', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Key Performance Indicators</span></div>
            <div className="row g-4 mb-4">
                {/* Active Rentals */}
                <div className="col-md-3">
                    <div className="dash-card">
                        <div className="d-flex align-items-center gap-3 mb-4">
                            <span style={{ color: '#a855f7' }}>
                                <Car size={20} />
                            </span>
                            <span style={{ color: '#94a3b8', fontSize: '12px', fontWeight: '600', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Active Rentals</span>
                        </div>
                        <div style={{ fontSize: '34px', fontWeight: '800', color: '#ffffff', letterSpacing: '-1px', lineHeight: 1, marginBottom: '16px' }}>{stats.activeRentals}</div>
                        <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '0 0 14px' }}></div>
                        <div className="d-flex justify-content-between align-items-center" style={{ marginTop: 'auto' }}>
                            <div style={{ fontSize: '11.5px', color: '#64748b' }}>Returns Today&nbsp;<span style={{ color: '#e879f9', fontWeight: '700' }}>{stats.returnsToday}</span></div>
                            <svg width="56" height="22" viewBox="0 0 60 20" className="kpi-spark">
                                <path d="M0,15 Q5,10 10,15 T20,5 T30,15 T40,5 T50,10 T60,0" fill="none" stroke="#a855f7" strokeWidth="2.5" strokeLinecap="round" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Total Revenue */}
                <div className="col-md-3">
                    <div className="dash-card">
                        <div className="d-flex align-items-center gap-3 mb-4">
                            <span style={{ color: '#a855f7' }}>
                                <DollarSign size={20} />
                            </span>
                            <span style={{ color: '#94a3b8', fontSize: '12px', fontWeight: '600', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Total Revenue</span>
                        </div>
                        <div style={{ marginBottom: '4px' }}>
                            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>AED&nbsp;</span>
                            <span style={{ fontSize: '32px', fontWeight: '800', color: '#ffffff', letterSpacing: '-1px', lineHeight: 1 }}>{formatCurrency(stats.totalRevenue)}</span>
                        </div>
                        <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '14px 0' }}></div>
                        <div className="d-flex justify-content-between align-items-center" style={{ marginTop: 'auto' }}>
                            <div style={{ fontSize: '11.5px', color: '#64748b' }}>Completed&nbsp;<span style={{ color: '#4ade80', fontWeight: '700' }}>{stats.revenueBookings}</span></div>
                            <svg width="56" height="22" viewBox="0 0 60 20" className="kpi-spark">
                                <path d="M0,15 Q5,10 10,15 T20,10 T30,15 T40,5 T50,5 T60,0" fill="none" stroke="#a855f7" strokeWidth="2.5" strokeLinecap="round" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Available Vehicles */}
                <div className="col-md-3">
                    <div className="dash-card">
                        <div className="d-flex align-items-center gap-3 mb-4">
                            <span style={{ color: '#a855f7' }}>
                                <Car size={20} />
                            </span>
                            <span style={{ color: '#94a3b8', fontSize: '12px', fontWeight: '600', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Available</span>
                        </div>
                        <div style={{ fontSize: '34px', fontWeight: '800', color: '#ffffff', letterSpacing: '-1px', lineHeight: 1, marginBottom: '16px' }}>{stats.availableVehicles}</div>
                        <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '0 0 14px' }}></div>
                        <div className="d-flex justify-content-between align-items-center" style={{ marginTop: 'auto' }}>
                            <div style={{ fontSize: '11.5px', color: '#64748b' }}>Reserved Today&nbsp;<span style={{ color: '#22d3ee', fontWeight: '700' }}>{stats.reservedToday}</span></div>
                            <svg width="56" height="22" viewBox="0 0 60 20" className="kpi-spark">
                                <path d="M0,15 Q5,20 10,15 T20,10 T30,20 T40,5 T50,15 T60,10" fill="none" stroke="#a855f7" strokeWidth="2.5" strokeLinecap="round" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Reserved Cars */}
                <div className="col-md-3">
                    <div className="dash-card" style={{ cursor: 'pointer' }} onClick={() => setShowReservedModal(true)} title="Click to view existing reserved car details">
                        <div className="d-flex align-items-center gap-3 mb-4">
                            <span style={{ color: '#a855f7' }}>
                                <CalendarCheck size={20} />
                            </span>
                            <span style={{ color: '#94a3b8', fontSize: '12px', fontWeight: '600', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Reserved Cars</span>
                        </div>
                        <div style={{ fontSize: '34px', fontWeight: '800', color: '#ffffff', letterSpacing: '-1px', lineHeight: 1, marginBottom: '16px' }}>{stats.reservedCars}</div>
                        <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '0 0 14px' }}></div>
                        <div className="d-flex justify-content-between align-items-center" style={{ marginTop: 'auto' }}>
                            <div style={{ fontSize: '11.5px', color: '#64748b' }}>Pickups Today&nbsp;<span style={{ color: '#c084fc', fontWeight: '700' }}>{stats.reservedToday}</span></div>
                            <svg width="56" height="22" viewBox="0 0 60 20" className="kpi-spark">
                                <path d="M0,5 Q5,15 10,10 T20,20 T30,5 T40,15 T50,5 T60,15" fill="none" stroke="#a855f7" strokeWidth="2.5" strokeLinecap="round" />
                            </svg>
                        </div>
                    </div>
                </div>
            </div>

            {/* Monthly Overview Mini-Cards Row */}
            <div className="section-label mb-3"><span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: '600', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Monthly Overview</span></div>
            <div className="d-flex gap-3 mb-4" style={{ flexWrap: 'wrap' }}>
                {[
                    { label: 'New Bookings', key: 'newBookings', color: '#e879f9', borderColor: 'rgba(225,78,202,0.7)' },
                    { label: 'Completed Rentals', key: 'completedRentals', color: '#4ade80', borderColor: 'rgba(34,197,94,0.7)' },
                    { label: 'Cancelled Bookings', key: 'cancelledBookings', color: '#f87171', borderColor: 'rgba(239,68,68,0.7)' },
                    { label: 'New Customers', key: 'newCustomers', color: '#c084fc', borderColor: 'rgba(168,85,247,0.7)' }
                ].map(({ label, key, color, borderColor }) => {
                    const item = monthlyOverview[key];
                    return (
                        <div key={key} className="monthly-mini-card d-flex flex-column justify-content-between">
                            <div style={{ fontSize: '10.5px', color: '#64748b', marginBottom: '10px', fontWeight: '700', letterSpacing: '0.8px', textTransform: 'uppercase' }}>
                                {label} <span style={{ fontWeight: '400', opacity: 0.7 }}>({monthLabel})</span>
                            </div>
                            <div style={{ fontSize: '30px', fontWeight: '800', color: '#ffffff', letterSpacing: '-0.5px', lineHeight: '1', marginBottom: '10px' }}>{item.count}</div>
                            <div className="d-flex align-items-center justify-content-between">
                                <div style={{ fontSize: '10.5px', color: '#475569', fontWeight: '500' }}>vs last month</div>
                                <span style={{
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    color: item.isUp ? '#4ade80' : '#f87171',
                                    background: item.isUp ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                                    border: `1px solid ${item.isUp ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)'}`,
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '3px'
                                }}>
                                    {item.isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                                    {item.change}%
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Analytics Row */}
            <div className="section-label mb-3"><span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: '600', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Analytics & Fleet</span></div>
            <div className="row g-4 mb-4">
                {/* Booking Status Breakdown (Radial Ring Chart) */}
                <div className="col-md-4">
                    <div className="dash-card">
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h5 className="fw-bold m-0" style={{ fontSize: '14px', color: '#e2e8f0', letterSpacing: '-0.2px' }}>Booking Status Breakdown</h5>
                        </div>

                        <div className="d-flex align-items-center justify-content-between">
                            {/* Concentric Radial Ring Chart */}
                            <div style={{
                                width: '130px', height: '130px',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                position: 'relative',
                                flexShrink: 0
                            }}>
                                <svg width="130" height="130" viewBox="0 0 100 100">
                                    {statusData.filter(s => s.count > 0).map((s, i) => {
                                        const radius = 40 - i * 6.5;
                                        const circ = 2 * Math.PI * radius;
                                        const offset = circ - (s.pct / 100) * circ;
                                        return (
                                            <g key={i}>
                                                {/* Background track */}
                                                <circle
                                                    cx="50"
                                                    cy="50"
                                                    r={radius}
                                                    fill="transparent"
                                                    stroke="rgba(255,255,255,0.03)"
                                                    strokeWidth="4.5"
                                                />
                                                {/* Active track */}
                                                <circle
                                                    cx="50"
                                                    cy="50"
                                                    r={radius}
                                                    fill="transparent"
                                                    stroke={s.color}
                                                    strokeWidth="4.5"
                                                    strokeDasharray={circ}
                                                    strokeDashoffset={offset}
                                                    transform="rotate(-90 50 50)"
                                                    className="animate-svg-circle"
                                                    style={{
                                                        transition: 'stroke-dashoffset 0.8s ease',
                                                        strokeLinecap: 'round',
                                                        filter: `drop-shadow(0 0 2px ${s.color}40)`
                                                    }}
                                                />
                                            </g>
                                        );
                                    })}
                                </svg>
                            </div>

                            {/* Metrics details */}
                            <div className="flex-grow-1 ps-4" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {statusData.map((s, i) => {
                                    const hasData = s.count > 0;
                                    return (
                                        <div
                                            key={i}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                fontSize: '12px',
                                                opacity: hasData ? 1 : 0.35,
                                                padding: '2px 0'
                                            }}
                                        >
                                            <div className="d-flex align-items-center gap-2" style={{ flex: 1 }}>
                                                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: s.color, boxShadow: `0 0 6px ${s.color}` }}></div>
                                                <span style={{ color: '#cbd5e1', fontWeight: '600' }}>{s.label}</span>
                                            </div>
                                            <div className="d-flex align-items-center gap-2">
                                                <span style={{ color: '#ffffff', fontWeight: 'bold' }}>{s.count}</span>
                                                <span style={{ color: s.color, fontWeight: '700', fontSize: '10px', minWidth: '30px', textAlign: 'right' }}>{s.pct}%</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Available Fleet Carousel */}
                <div className="col-md-4">
                    <div className="dash-card d-flex flex-column"
                        style={{ padding: '16px', minHeight: '230px' }}
                        onMouseEnter={() => setFleetHovered(true)}
                        onMouseLeave={() => setFleetHovered(false)}
                    >
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h5 className="fw-bold m-0" style={{ fontSize: '14px', color: '#e2e8f0', letterSpacing: '-0.2px' }}>Available Fleet</h5>
                        </div>

                        {availableCarsList.length === 0 ? (
                            <div className="flex-grow-1 d-flex flex-column align-items-center justify-content-center" style={{ color: '#64748b' }}>
                                <Car size={36} style={{ opacity: 0.25, marginBottom: '10px' }} />
                                <span style={{ fontSize: '13px' }}>No vehicles currently available.</span>
                            </div>
                        ) : (() => {
                            const car = availableCarsList[fleetIndex];
                            const imgSrc = getMediaUrl(car.image_url);
                            console.log("Dashboard Image:", imgSrc);
                            return (
                                <>
                                    <div style={{
                                        flex: 1,
                                        opacity: fleetFading ? 0 : 1,
                                        transition: 'opacity 0.3s ease',
                                        display: 'flex',
                                        gap: '14px',
                                        alignItems: 'center'
                                    }}>
                                        <div style={{
                                            width: '90px', height: '70px', borderRadius: '10px', flexShrink: 0,
                                            background: 'rgba(225, 78, 202,0.08)', border: '1px solid rgba(255,255,255,0.06)',
                                            overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center'
                                        }}>
                                            {imgSrc
                                                ? <img src={imgSrc} alt={car.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                : <Car size={28} color="#e14eca" style={{ opacity: 0.6 }} />}
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontWeight: '700', fontSize: '14px', color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {car.brand} {car.model}
                                            </div>
                                            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '3px' }}>
                                                {car.category || 'Standard'} &bull; {car.year}
                                            </div>
                                            <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <span style={{ fontSize: '10px', background: 'rgba(34,197,94,0.12)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.25)', borderRadius: '8px', padding: '2px 8px', fontWeight: '600' }}>✓ Available</span>
                                                {car.price_per_day > 0 && (
                                                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#22c55e' }}>
                                                        AED {formatCurrency(car.price_per_day)}<span style={{ fontSize: '10px', fontWeight: '400', color: '#64748b' }}>/day</span>
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        {availableCarsList.length >= 1 && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '72px' }}>
                                                <div style={{ background: 'rgba(225, 78, 202,0.08)', border: '1px solid rgba(225, 78, 202,0.18)', borderRadius: '8px', padding: '5px 8px', textAlign: 'center' }}>
                                                    <div style={{ fontSize: '15px', fontWeight: '700', color: '#e14eca', lineHeight: 1 }}>{car.totalBookings}</div>
                                                    <div style={{ fontSize: '9px', color: '#64748b', marginTop: '2px' }}>Total Trips</div>
                                                </div>
                                                <div style={{ background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.18)', borderRadius: '8px', padding: '5px 8px', textAlign: 'center' }}>
                                                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#a855f7', lineHeight: 1 }}>
                                                        {car.daysSinceLastRental === null ? '—' : car.daysSinceLastRental === 0 ? 'Today' : `${car.daysSinceLastRental}d`}
                                                    </div>
                                                    <div style={{ fontSize: '9px', color: '#64748b', marginTop: '2px' }}>Last Rented</div>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {availableCarsList.length > 1 && (
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginTop: '14px' }}>
                                            <button
                                                onClick={() => goFleet(fleetIndex - 1)}
                                                style={{ width: '24px', height: '24px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', transition: 'all 0.2s', flexShrink: 0, padding: 0 }}
                                                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(168, 85, 247, 0.15)'; e.currentTarget.style.color = '#a855f7'; e.currentTarget.style.borderColor = 'rgba(168, 85, 247, 0.4)'; }}
                                                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
                                            >&#8592;</button>
                                            <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                                                {availableCarsList.map((_, i) => (
                                                    <button key={i} onClick={() => goFleet(i)} style={{
                                                        width: i === fleetIndex ? '18px' : '6px',
                                                        height: '6px',
                                                        borderRadius: '3px',
                                                        border: 'none',
                                                        background: i === fleetIndex ? '#a855f7' : 'rgba(255,255,255,0.15)',
                                                        cursor: 'pointer',
                                                        padding: 0,
                                                        transition: 'all 0.3s ease'
                                                    }} />
                                                ))}
                                            </div>
                                            <button
                                                onClick={() => goFleet(fleetIndex + 1)}
                                                style={{ width: '24px', height: '24px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', transition: 'all 0.2s', flexShrink: 0, padding: 0 }}
                                                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(168, 85, 247, 0.15)'; e.currentTarget.style.color = '#a855f7'; e.currentTarget.style.borderColor = 'rgba(168, 85, 247, 0.4)'; }}
                                                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
                                            >&#8594;</button>
                                        </div>
                                    )}
                                </>
                            );
                        })()}
                    </div>
                </div>

                {/* Revenue Overview Line Chart */}
                <div className="col-md-4">
                    <div className="dash-card d-flex flex-column">
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h5 className="fw-bold m-0" style={{ fontSize: '14px', color: '#e2e8f0', letterSpacing: '-0.2px' }}>Revenue Overview</h5>
                            <select
                                className="chart-select"
                                value={revenueFilter}
                                onChange={e => setRevenueFilter(e.target.value)}
                            >
                                {FILTER_OPTIONS.map(o => (
                                    <option key={o.value} value={o.value}>{o.label}</option>
                                ))}
                            </select>
                        </div>
                        <div className="d-flex flex-grow-1 mt-auto">
                            <div className="d-flex flex-column justify-content-between text-end pe-2" style={{ color: '#64748b', fontSize: '10px', width: '42px', paddingBottom: '20px' }}>
                                <span>AED {maxR >= 1000 ? Math.round(maxR / 1000) + 'k' : Math.round(maxR)}</span>
                                <span>AED {maxR >= 2000 ? Math.round(maxR / 2000) + 'k' : Math.round(maxR / 2)}</span>
                                <span>AED 0</span>
                            </div>
                            <div className="flex-grow-1 position-relative border-bottom border-start border-secondary border-opacity-25 ps-2" style={{ height: '140px' }}>
                                <svg width="100%" height="100%" viewBox="0 0 300 100" preserveAspectRatio="none" style={{ overflow: 'visible' }}>
                                    <defs>
                                        <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                                            <stop offset="0%" stopColor="#3b82f6" />
                                            <stop offset="50%" stopColor="#8b5cf6" />
                                            <stop offset="100%" stopColor="#ec4899" />
                                        </linearGradient>
                                        <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="rgba(139, 92, 246, 0.22)" />
                                            <stop offset="100%" stopColor="rgba(139, 92, 246, 0)" />
                                        </linearGradient>
                                        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                                            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
                                            <feMerge>
                                                <feMergeNode in="blur" />
                                                <feMergeNode in="SourceGraphic" />
                                            </feMerge>
                                        </filter>
                                    </defs>
                                    {/* Horizontal Dashed Gridlines */}
                                    <line x1="0" y1="25" x2="300" y2="25" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 3" />
                                    <line x1="0" y1="50" x2="300" y2="50" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 3" />
                                    <line x1="0" y1="75" x2="300" y2="75" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 3" />

                                    {fillPath && <path d={fillPath} fill="url(#revGrad)" />}
                                    {linePath && <path d={linePath} fill="none" stroke="url(#lineGrad)" strokeWidth="3" filter="url(#glow)" vectorEffect="non-scaling-stroke" />}
                                    {revenueChartData.map((d, i) => {
                                        const cx = n > 1 ? (i / (n - 1)) * 300 : 150;
                                        const cy = 100 - ((d.rev / maxR) * 100);
                                        return (
                                            <g
                                                key={i}
                                                className="chart-dot-group"
                                                onMouseEnter={() => setHoveredDot({ index: i, rev: d.rev, date: d.dateStr, x: cx, y: cy })}
                                                onMouseLeave={() => setHoveredDot(null)}
                                            >
                                                <circle cx={cx} cy={cy} r="6" fill="#8b5cf6" opacity="0.25" className="chart-pulse-ring" style={{ transition: 'all 0.2s ease-in-out' }} />
                                                <circle cx={cx} cy={cy} r="3" fill="#ffffff" stroke="#8b5cf6" strokeWidth="2.5" />
                                            </g>
                                        );
                                    })}
                                </svg>
                                {hoveredDot && (
                                    <div style={{
                                        position: 'absolute',
                                        left: `${(hoveredDot.x / 300) * 100}%`,
                                        top: `${(hoveredDot.y / 100) * 140 - 45}px`,
                                        transform: 'translateX(-50%)',
                                        background: 'rgba(15, 23, 42, 0.95)',
                                        border: '1px solid rgba(139, 92, 246, 0.5)',
                                        borderRadius: '6px',
                                        padding: '4px 8px',
                                        fontSize: '11px',
                                        color: '#ffffff',
                                        pointerEvents: 'none',
                                        whiteSpace: 'nowrap',
                                        boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                                        zIndex: 10,
                                        transition: 'all 0.15s ease-out'
                                    }}>
                                        <div style={{ fontWeight: '600', color: '#94a3b8', fontSize: '9px', textTransform: 'uppercase' }}>{hoveredDot.date}</div>
                                        <div style={{ color: '#22c55e', fontSize: '11.5px', fontWeight: 'bold', marginTop: '1px' }}>
                                            AED {Number(hoveredDot.rev).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </div>
                                    </div>
                                )}
                                <div className="d-flex justify-content-between position-absolute w-100" style={{ bottom: '-20px', left: 0 }}>
                                    {revenueChartData
                                        .filter((_, i) => revenueChartData.length <= 12 || i % Math.ceil(revenueChartData.length / 12) === 0)
                                        .map((d, i) => <span key={i} style={{ fontSize: '8px', color: '#64748b' }}>{d.dateStr}</span>)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Top Rental Customers & Share Message Panel ──────────────────────── */}
            <div className="section-label mb-3"><span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: '600', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Customers & Communication</span></div>
            <div className="row g-4">
                {/* Top Rental Customers Table */}
                <div className="col-lg-8">
                    <div className="dash-card">
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <div className="d-flex align-items-center gap-2">
                                <Award size={18} color="#fbbf24" />
                                <h5 className="fw-bold m-0" style={{ fontSize: '14px', color: '#e2e8f0', letterSpacing: '-0.2px' }}>Top Rental Customers</h5>
                            </div>
                            <span style={{ fontSize: '10.5px', color: '#64748b', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px', padding: '2px 10px', fontWeight: '600' }}>by bookings</span>
                        </div>
                        <div className="table-responsive" style={{ maxHeight: '520px', overflowY: 'auto' }}>
                            <table className="dash-table">
                                <thead>
                                    <tr>
                                        <th style={{ width: '48px' }}>Rank</th>
                                        <th>Customer Name</th>
                                        <th>Mobile Number</th>
                                        <th className="text-center">Total Bookings</th>
                                        <th className="text-center">booked</th>
                                        <th className="text-center">Completed</th>
                                        <th className="text-end">Total Spent</th>
                                        <th className="text-end" style={{ paddingRight: '4px' }}>Last Rental</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {topCustomers.length > 0 ? topCustomers.map((cust, index) => (
                                        <tr key={cust.id} className="top-customer-row">
                                            <td>
                                                <div className={`rank-badge ${index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : ''}`}>
                                                    {index < 3 ? ['1', '2', '3'][index] : `${index + 1}`}
                                                </div>
                                            </td>
                                            <td className="fw-semibold" style={{ color: '#f1f5f9' }}>{cust.name}</td>
                                            <td style={{ color: '#94a3b8', fontFamily: 'monospace', fontSize: '12px' }}>{cust.mobile}</td>
                                            <td className="text-center"><span style={{ fontWeight: '800', color: '#c084fc', fontSize: '14px' }}>{cust.totalBookings}</span></td>
                                            <td className="text-center"><span style={{ fontWeight: '700', color: '#4ade80' }}>{cust.booked}</span></td>
                                            <td className="text-center"><span style={{ fontWeight: '700', color: '#22d3ee' }}>{cust.completed}</span></td>
                                            <td className="text-end fw-semibold" style={{ color: '#f1f5f9' }}>AED {formatCurrency(cust.totalSpent)}</td>
                                            <td className="text-end" style={{ color: '#64748b', paddingRight: '4px', fontSize: '12px' }}>{cust.lastRentalDate}</td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan="8" className="text-center py-4" style={{ color: '#64748b' }}>
                                                <Users size={28} style={{ opacity: 0.3, marginBottom: '8px', display: 'block', margin: '0 auto 8px' }} />
                                                No customer rental data available yet
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Share Message with Customers Panel */}
                <div className="col-lg-4">
                    <div className="dash-card d-flex flex-column" style={{ minHeight: '400px' }}>
                        <div className="d-flex align-items-center gap-2 mb-3">
                            <MessageSquare size={18} color="#8b5cf6" />
                            <h5 className="fw-bold m-0" style={{ fontSize: '15px' }}>Share Message with Customers</h5>
                        </div>

                        {/* Template Selector */}
                        <div className="mb-3">
                            <label style={{ fontSize: '11px', color: '#64748b', marginBottom: '6px', display: 'block', fontWeight: '500' }}>Select Template</label>
                            <CustomDropdown
                                placeholder="Select Template"
                                value={selectedTemplate}
                                onChange={(val) => setSelectedTemplate(val)}
                                options={[
                                    { value: "Offers", label: "Offers" },
                                    { value: "Summer Special Offer", label: "Summer Special Offer" },
                                    { value: "Weekend Discount", label: "Weekend Discount" },
                                    { value: "Referral Bonus", label: "Referral Bonus" },
                                    { value: "General Reminder", label: "General Reminder" },
                                    { value: "Loyalty Rewards", label: "Loyalty Rewards" },
                                    { value: "Festival Offer", label: "Festival Offer" }
                                ]}
                            />
                        </div>

                        {/* Message Preview Card */}
                        <div className="preview-card mb-3">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span style={{ fontSize: '11px', color: '#a5b4fc', fontWeight: '600' }}>Default Message</span>
                                <span style={{ fontSize: '9px', background: 'rgba(99,102,241,0.15)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '4px', padding: '2px 6px' }}>
                                    {selectedCustomerIds.length > 1 ? 'Personalized Batch' : 'Template'}
                                </span>
                            </div>
                            <p style={{ margin: 0, color: '#94a3b8', fontSize: '11px', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                                {getMessageText(selectedTemplate, singleSelectedCust ? singleSelectedCust.name : '{Customer Name}')}
                            </p>
                            <div className="text-end mt-2">
                                <button
                                    style={{ fontSize: '10px', background: 'rgba(225, 78, 202,0.08)', border: '1px solid rgba(225, 78, 202,0.3)', color: '#e14eca', borderRadius: '6px', padding: '3px 10px', cursor: 'pointer' }}
                                    onClick={() => setMessageText(getMessageText(selectedTemplate, singleSelectedCust ? singleSelectedCust.name : '{Customer Name}'))}
                                >
                                    Use This Message
                                </button>
                            </div>
                        </div>

                        {/* Custom Message Textarea */}
                        <div className="mb-3">
                            <label style={{ fontSize: '11px', color: '#64748b', marginBottom: '6px', display: 'block' }}>Or type your message...</label>
                            <textarea
                                className="message-textarea"
                                value={messageText}
                                onChange={(e) => {
                                    if (e.target.value.length <= 500) setMessageText(e.target.value);
                                }}
                                placeholder="Type your message here..."
                            />
                            <div className="d-flex justify-content-between align-items-center">
                                <span style={{ fontSize: '9px', color: '#64748b' }}>
                                    {selectedCustomerIds.length > 1 ? 'Use {Customer Name} for personalized names' : 'Editable field'}
                                </span>
                                <span style={{ fontSize: '10px', color: messageText.length > 450 ? '#eab308' : '#64748b' }}>{messageText.length}/500</span>
                            </div>
                        </div>

                        {/* Send To Dropdown + Button */}
                        <div className="mt-auto pt-2">
                            <label style={{ fontSize: '11px', color: '#64748b', marginBottom: '6px', display: 'block' }}>Send To</label>
                            <div className="d-flex gap-2">
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <MultiCustomerDropdown
                                        placeholder="Select Recipient(s)..."
                                        selectedIds={selectedCustomerIds}
                                        onChange={(newIds) => setSelectedCustomerIds(newIds)}
                                        customers={dropdownCustomers}
                                        icon={<WhatsAppLogo size={16} />}
                                        direction="up"
                                    />
                                </div>
                                <button
                                    onClick={handleSendMessage}
                                    style={{
                                        height: '36px',
                                        padding: '0 14px',
                                        background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
                                        border: 'none',
                                        borderRadius: '8px',
                                        color: '#ffffff',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        flexShrink: 0,
                                        boxShadow: '0 4px 14px rgba(124, 58, 237, 0.45)',
                                        transition: 'all 0.2s ease'
                                    }}
                                    onMouseEnter={e => { e.currentTarget.style.opacity = '0.9'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                                    onMouseLeave={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.transform = 'translateY(0)'; }}
                                >
                                    <Send size={12} color="#ffffff" /> Send
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>


            {/* alerts */}
            {/* ── Alerts & Notifications Section ── */}
           {/* alerts */}
{/* ── Alerts & Notifications Section ── */}
<div className="section-label mb-3 mt-4">
    <span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: '600', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
        Alerts & Notifications
    </span>
    {alerts.length > 0 && (
        <span style={{
            marginLeft: '8px',
            background: '#ef4444',
            color: 'white',
            fontSize: '10px',
            fontWeight: '700',
            padding: '2px 10px',
            borderRadius: '20px'
        }}>
            {alerts.length} Alert{alerts.length > 1 ? 's' : ''}
        </span>
    )}
</div>

<div className="row g-4">
    <div className="col-12">
        <div className="dash-card" style={{ padding: '20px' }}>
            {/* Filter Tabs */}
            <div className="d-flex gap-3 mb-4 flex-wrap align-items-center">
                <div style={{ display: 'flex', gap: '6px', background: 'rgba(15,23,42,0.4)', borderRadius: '8px', padding: '4px' }}>
                    {[
                        { value: 'all', label: 'All' },
                        { value: 'expiry', label: 'Expiry' },
                        { value: 'maintenance', label: 'Maintenance' }
                    ].map(filter => (
                        <button
                            key={filter.value}
                            onClick={() => setAlertFilter(filter.value)}
                            style={{
                                padding: '5px 14px',
                                fontSize: '11px',
                                fontWeight: '700',
                                borderRadius: '6px',
                                border: 'none',
                                cursor: 'pointer',
                                background: alertFilter === filter.value ? 'rgba(168,85,247,0.2)' : 'transparent',
                                color: alertFilter === filter.value ? '#c084fc' : '#94a3b8',
                                transition: 'all 0.2s ease'
                            }}
                        >
                            {filter.label}
                        </button>
                    ))}
                </div>
                <span style={{ fontSize: '11px', color: '#64748b' }}>
                    {alerts.filter(a => alertFilter === 'all' || a.type === alertFilter ||
                        (alertFilter === 'expiry' && ['insurance', 'mulkiya', 'maintenance'].includes(a.type)) ||
                        (alertFilter === 'maintenance' && ['battery', 'oil_change', 'brake_pads'].includes(a.type))
                    ).length} showing
                </span>
            </div>

            {/* Alerts Grid */}
            {alerts.length === 0 ? (
                <div style={{
                    textAlign: 'center',
                    padding: '40px 20px',
                    color: '#64748b'
                }}>
                    <div style={{ fontSize: '36px', marginBottom: '12px', opacity: 0.3 }}>🔔</div>
                    <p style={{ fontSize: '14px', fontWeight: '500' }}>No alerts at the moment</p>
                    <p style={{ fontSize: '12px' }}>All vehicles are up to date!</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '12px' }}>
                    {alerts
                        .filter(a => {
                            if (alertFilter === 'all') return true;
                            if (alertFilter === 'expiry') return ['insurance', 'mulkiya', 'maintenance'].includes(a.type);
                            if (alertFilter === 'maintenance') return ['battery', 'oil_change', 'brake_pads'].includes(a.type);
                            return true;
                        })
                        .map((alert, index) => {
                            // Icon and color based on alert type
                            const alertConfig = {
                                insurance: { icon: '🛡️', color: '#fbbf24', bg: 'rgba(251,191,36,0.1)' },
                                mulkiya: { icon: '📄', color: '#60a5fa', bg: 'rgba(96,165,250,0.1)' },
                                maintenance: { icon: '🔧', color: '#34d399', bg: 'rgba(52,211,153,0.1)' },
                                battery: { icon: '🔋', color: '#f87171', bg: 'rgba(248,113,113,0.1)' },
                                oil_change: { icon: '🛢️', color: '#fb923c', bg: 'rgba(251,146,60,0.1)' },
                            };
                            const config = alertConfig[alert.type] || { icon: '⚠️', color: '#94a3b8', bg: 'rgba(148,163,184,0.1)' };

                            return (
                                <div
                                    key={`${alert.car_id}-${alert.type}-${index}`}
                                    style={{
                                        background: 'rgba(15,23,42,0.6)',
                                        border: `1px solid ${alert.priority === 'high' ? 'rgba(239,68,68,0.4)' : 'rgba(255,255,255,0.08)'}`,
                                        borderRadius: '12px',
                                        padding: '14px 16px',
                                        display: 'flex',
                                        gap: '12px',
                                        alignItems: 'flex-start',
                                        transition: 'all 0.2s ease',
                                        boxShadow: alert.priority === 'high' ? '0 0 20px rgba(239,68,68,0.1)' : 'none'
                                    }}
                                >
                                    {/* Icon */}
                                    <div style={{
                                        width: '36px',
                                        height: '36px',
                                        borderRadius: '10px',
                                        background: config.bg,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '18px',
                                        flexShrink: 0
                                    }}>
                                        {config.icon}
                                    </div>

                                    {/* Content */}
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                                            <div>
                                                <div style={{
                                                    fontWeight: '700',
                                                    fontSize: '13px',
                                                    color: '#f8fafc',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '6px'
                                                }}>
                                                    {alert.title}
                                                    {alert.priority === 'high' && (
                                                        <span style={{
                                                            fontSize: '8px',
                                                            background: '#ef4444',
                                                            color: 'white',
                                                            padding: '1px 8px',
                                                            borderRadius: '10px',
                                                            fontWeight: '700',
                                                            textTransform: 'uppercase'
                                                        }}>Urgent</span>
                                                    )}
                                                </div>
                                                <div style={{
                                                    fontSize: '11px',
                                                    color: '#94a3b8',
                                                    marginTop: '2px'
                                                }}>
                                                    {alert.brand} {alert.model} ({alert.year})
                                                </div>
                                            </div>
                                            {alert.image_url && (
                                                <img
                                                    src={getMediaUrl(alert.image_url)}
                                                    alt={`${alert.brand} ${alert.model}`}
                                                    style={{
                                                        width: '40px',
                                                        height: '30px',
                                                        borderRadius: '6px',
                                                        objectFit: 'cover',
                                                        flexShrink: 0
                                                    }}
                                                />
                                            )}
                                        </div>
                                        <div style={{
                                            fontSize: '12px',
                                            color: '#e2e8f0',
                                            marginTop: '6px',
                                            padding: '6px 10px',
                                            background: 'rgba(255,255,255,0.03)',
                                            borderRadius: '6px',
                                            border: '1px solid rgba(255,255,255,0.05)'
                                        }}>
                                            {alert.message}
                                        </div>


                                    </div>
                                </div>
                            );
                        })}
                </div>
            )}
        </div>
    </div>
</div>

            {sendQueueModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(12px)',
                    zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
                }}>
                    <div style={{
                        background: '#0f172a', border: '1px solid rgba(168, 85, 247, 0.3)',
                        borderRadius: '16px', width: '100%', maxWidth: '580px', padding: '24px',
                        boxShadow: '0 20px 50px rgba(0,0,0,0.6)', color: '#f8fafc'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '12px' }}>
                            <div>
                                <h5 style={{ margin: 0, fontWeight: '700', fontSize: '16px', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <WhatsAppLogo size={20} /> Send Messages ({sentSet.size} / {queueList.length} Sent)
                                </h5>
                                <span style={{ fontSize: '11px', color: '#94a3b8' }}>Send personalized WhatsApp messages to all selected members</span>
                            </div>
                            <button
                                onClick={() => setSendQueueModal(false)}
                                style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}
                            >×</button>
                        </div>

                        {/* Guided Step-by-Step Sender & Open All Tabs */}
                        {(() => {
                            const nextItem = queueList.find(item => !sentSet.has(item.id));
                            return (
                                <div style={{ marginBottom: '14px', background: 'rgba(124, 58, 237, 0.1)', border: '1px dashed rgba(168, 85, 247, 0.4)', borderRadius: '12px', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                                    <div style={{ fontSize: '12.5px', color: '#c084fc', fontWeight: '500' }}>
                                        {nextItem ? (
                                            <>Next up: <strong>{nextItem.name}</strong> ({sentSet.size + 1} of {queueList.length})</>
                                        ) : (
                                            <>🎉 <strong>All messages sent!</strong></>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                        {nextItem ? (
                                            <button
                                                onClick={handleSendNext}
                                                style={{
                                                    background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                                                    color: '#ffffff',
                                                    border: 'none',
                                                    borderRadius: '10px',
                                                    padding: '8px 16px',
                                                    fontSize: '13px',
                                                    fontWeight: '700',
                                                    cursor: 'pointer',
                                                    boxShadow: '0 4px 14px rgba(37, 211, 102, 0.35)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '6px'
                                                }}
                                            >
                                                💬 Send to {nextItem.name}
                                            </button>
                                        ) : (
                                            <span style={{ color: '#4ade80', fontWeight: '700', fontSize: '13px' }}>✓ Completed!</span>
                                        )}
                                        {queueList.length - sentSet.size > 1 && (
                                            <button
                                                onClick={handleSendAll}
                                                title="Opens all tabs at once (requires popups allowed in browser)"
                                                style={{
                                                    background: 'rgba(255,255,255,0.06)',
                                                    color: '#cbd5e1',
                                                    border: '1px solid rgba(255,255,255,0.12)',
                                                    borderRadius: '10px',
                                                    padding: '8px 12px',
                                                    fontSize: '11.5px',
                                                    fontWeight: '600',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                ⚡ Open All Tabs
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Recipient Cards Queue */}
                        <div style={{ maxHeight: '320px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                            {queueList.map((item, idx) => {
                                const isSent = sentSet.has(item.id);
                                return (
                                    <div key={item.id} style={{
                                        background: isSent ? 'rgba(34, 197, 94, 0.08)' : 'rgba(255, 255, 255, 0.03)',
                                        border: `1px solid ${isSent ? 'rgba(34, 197, 94, 0.3)' : 'rgba(255, 255, 255, 0.08)'}`,
                                        borderRadius: '12px', padding: '12px 14px', transition: 'all 0.2s ease'
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                            <div style={{ fontWeight: '600', fontSize: '13.5px', color: '#f1f5f9' }}>
                                                <span style={{ color: '#a855f7', marginRight: '6px' }}>#{idx + 1}</span> {item.name} <span style={{ color: '#94a3b8', fontSize: '11px', fontWeight: '400' }}>({item.mobile})</span>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    window.open(item.waUrl, '_blank');
                                                    setSentSet(prev => {
                                                        const next = new Set(prev);
                                                        next.add(item.id);
                                                        return next;
                                                    });
                                                }}
                                                style={{
                                                    background: isSent ? 'rgba(34, 197, 94, 0.2)' : 'linear-gradient(135deg, #7c3aed, #6d28d9)',
                                                    color: '#ffffff', border: isSent ? '1px solid #22c55e' : 'none',
                                                    borderRadius: '8px', padding: '6px 14px', fontSize: '11.5px', fontWeight: '600',
                                                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                                                }}
                                            >
                                                {isSent ? '✓ Sent' : '💬 Send Single'}
                                            </button>
                                        </div>
                                        <div style={{ fontSize: '11px', color: '#94a3b8', background: 'rgba(0,0,0,0.25)', padding: '8px 10px', borderRadius: '6px', whiteSpace: 'pre-wrap', lineHeight: '1.4' }}>
                                            {item.text}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <button
                                onClick={handleSendAll}
                                style={{
                                    background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
                                    color: '#ffffff', border: 'none',
                                    borderRadius: '8px', padding: '8px 16px', fontSize: '12px', fontWeight: '600', cursor: 'pointer'
                                }}
                            >
                                🚀 Send To All Unsent ({queueList.length - sentSet.size})
                            </button>
                            <button
                                onClick={() => setSendQueueModal(false)}
                                style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: '#f8fafc', padding: '8px 20px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Existing Reserved Cars Modal */}
            {showReservedModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
                    background: 'rgba(2, 6, 23, 0.75)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999, padding: '16px'
                }}>
                    <div style={{
                        background: 'linear-gradient(150deg, rgba(30,41,59,0.95) 0%, rgba(15,23,42,0.98) 100%)',
                        border: '1px solid rgba(168,85,247,0.3)', borderRadius: '18px', width: '650px', maxWidth: '95vw',
                        maxHeight: '85vh', display: 'flex', flexDirection: 'column', overflow: 'hidden',
                        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.7)'
                    }}>
                        <div style={{
                            padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)',
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                        }}>
                            <div>
                                <h4 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#f8fafc' }}>
                                    🚗 Existing Reserved Cars Details ({reservedCarsList.length})
                                </h4>
                                <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>
                                    Vehicles currently reserved or on active rentals for today
                                </p>
                            </div>
                            <button
                                onClick={() => setShowReservedModal(false)}
                                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div style={{ padding: '16px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {reservedCarsList.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
                                    <Car size={40} style={{ opacity: 0.3, marginBottom: '12px' }} />
                                    <div style={{ fontSize: '14px', fontWeight: '600', color: '#cbd5e1' }}>No Reserved Cars Today</div>
                                    <div style={{ fontSize: '12px', marginTop: '4px' }}>All vehicles are currently available in inventory.</div>
                                </div>
                            ) : (
                                reservedCarsList.map((car) => {
                                    const b = car.activeBooking || {};
                                    const imgSrc = getMediaUrl(car.image_url);
                                    return (
                                        <div key={car.id} style={{
                                            background: 'rgba(255, 255, 255, 0.03)',
                                            border: '1px solid rgba(255, 255, 255, 0.08)',
                                            borderRadius: '12px', padding: '14px',
                                            display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap'
                                        }}>
                                            <div style={{
                                                width: '80px', height: '60px', borderRadius: '10px', overflow: 'hidden',
                                                background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(255,255,255,0.08)',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                                            }}>
                                                {imgSrc ? (
                                                    <img src={imgSrc} alt={car.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                ) : (
                                                    <Car size={24} color="#a855f7" />
                                                )}
                                            </div>
                                            <div style={{ flex: 1, minWidth: '180px' }}>
                                                <div style={{ fontSize: '14px', fontWeight: '700', color: '#f8fafc' }}>
                                                    {car.brand} {car.model} <span style={{ fontSize: '11px', color: '#a855f7', marginLeft: '6px' }}>({car.plate_number || 'No Plate'})</span>
                                                </div>
                                                <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '3px' }}>
                                                    Customer: <strong style={{ color: '#e2e8f0' }}>{b.customer_name || `Cust #${b.cus_id || 'N/A'}`}</strong> {b.customer_phone ? `(${b.customer_phone})` : ''}
                                                </div>
                                                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                                                    📅 {b.start_date ? new Date(b.start_date).toLocaleDateString() : 'N/A'} &rarr; {b.end_date ? new Date(b.end_date).toLocaleDateString() : 'N/A'}
                                                </div>
                                            </div>
                                            <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                                <span style={{
                                                    display: 'inline-block', fontSize: '10px', fontWeight: '700',
                                                    textTransform: 'uppercase', padding: '3px 8px', borderRadius: '6px',
                                                    background: 'rgba(168,85,247,0.15)', color: '#c084fc', border: '1px solid rgba(168,85,247,0.3)'
                                                }}>
                                                    {b.status || car.status || 'Reserved'}
                                                </span>
                                                {b.total_price > 0 && (
                                                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#4ade80', marginTop: '6px' }}>
                                                        AED {formatCurrency(b.total_price)}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(255,255,255,0.08)', textAlign: 'right' }}>
                            <button
                                onClick={() => setShowReservedModal(false)}
                                style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: '#f8fafc', padding: '6px 18px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default Dashboard;
