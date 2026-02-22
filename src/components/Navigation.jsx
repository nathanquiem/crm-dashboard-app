import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

export default function Navigation() {
    const navigate = useNavigate();
    const [scrolled, setScrolled] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const [clock, setClock] = useState(time);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 10);
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        const t = setInterval(() => setClock(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })), 60000);
        return () => clearInterval(t);
    }, []);

    const handleLogout = () => {
        sessionStorage.removeItem('auth_token');
        navigate('/login');
    };

    const navLinkStyle = ({ isActive }) => ({
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
        padding: '8px 16px',
        borderRadius: 10,
        fontSize: 13,
        fontWeight: 600,
        fontFamily: 'DM Sans, sans-serif',
        textDecoration: 'none',
        transition: 'all 0.2s ease',
        position: 'relative',
        whiteSpace: 'nowrap',
        color: isActive ? 'white' : 'var(--muted)',
        background: isActive
            ? 'linear-gradient(135deg, rgba(124,58,237,0.25), rgba(6,182,212,0.15))'
            : 'transparent',
        border: `1px solid ${isActive ? 'rgba(124,58,237,0.4)' : 'transparent'}`,
        boxShadow: isActive ? '0 0 16px rgba(124,58,237,0.2)' : 'none',
    });

    return (
        <>
            <header
                className="nav-root"
                style={{
                    boxShadow: scrolled
                        ? '0 2px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(124,58,237,0.08)'
                        : '0 1px 0 rgba(255,255,255,0.04)',
                    transition: 'box-shadow 0.3s ease',
                }}
            >
                <div style={{
                    maxWidth: 1480,
                    margin: '0 auto',
                    padding: '0 24px',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                }}>
                    {/* Logo */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                        <div style={{
                            width: 38, height: 38, borderRadius: 11,
                            background: 'linear-gradient(135deg, #7c3aed, #06b6d4)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 18,
                            boxShadow: '0 4px 16px rgba(124,58,237,0.45)',
                            flexShrink: 0,
                        }}>
                            📞
                        </div>
                        <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 16 }}>
                            Sales
                            <span style={{
                                background: 'linear-gradient(135deg, #a78bfa, #22d3ee)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                backgroundClip: 'text',
                            }}>Dash</span>
                        </span>
                    </div>

                    {/* Desktop Nav */}
                    <nav style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid var(--border)',
                        borderRadius: 14,
                        padding: 4,
                    }}
                        className="nav-desktop"
                    >
                        <NavLink to="/crm" style={navLinkStyle}>
                            📞 CRM
                        </NavLink>
                        <NavLink to="/dashboard" style={navLinkStyle}>
                            📊 Dashboard
                        </NavLink>
                    </nav>

                    {/* Right: clock + live + logout */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                        {/* Live badge */}
                        <div style={{
                            display: 'flex', alignItems: 'center', gap: 6,
                            padding: '6px 12px',
                            background: 'rgba(16,185,129,0.06)',
                            border: '1px solid rgba(16,185,129,0.15)',
                            borderRadius: 99,
                            fontSize: 11,
                            color: '#34d399',
                            fontWeight: 600,
                            letterSpacing: '0.05em',
                        }}
                            className="nav-live"
                        >
                            <span className="pulse-dot" />
                            {clock}
                        </div>

                        {/* Mobile menu btn */}
                        <button
                            onClick={() => setMobileOpen(v => !v)}
                            className="btn-ghost nav-burger"
                            style={{ width: 38, height: 38, display: 'none', fontSize: 16 }}
                            aria-label="Menu"
                        >
                            ☰
                        </button>

                        {/* Logout */}
                        <button
                            onClick={handleLogout}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 7,
                                padding: '7px 16px',
                                background: 'transparent',
                                border: '1px solid var(--border)',
                                borderRadius: 10,
                                color: 'var(--muted)',
                                cursor: 'pointer',
                                fontSize: 12,
                                fontWeight: 600,
                                fontFamily: 'DM Sans, sans-serif',
                                transition: 'all 0.18s ease',
                                whiteSpace: 'nowrap',
                            }}
                            onMouseEnter={e => {
                                e.currentTarget.style.color = '#f87171';
                                e.currentTarget.style.borderColor = 'rgba(239,68,68,0.3)';
                                e.currentTarget.style.background = 'rgba(239,68,68,0.06)';
                                e.currentTarget.style.boxShadow = '0 0 16px rgba(239,68,68,0.12)';
                            }}
                            onMouseLeave={e => {
                                e.currentTarget.style.color = 'var(--muted)';
                                e.currentTarget.style.borderColor = 'var(--border)';
                                e.currentTarget.style.background = 'transparent';
                                e.currentTarget.style.boxShadow = 'none';
                            }}
                        >
                            ← <span className="nav-logout-text">Sair</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 99,
                    background: 'rgba(0,0,0,0.6)',
                    backdropFilter: 'blur(8px)',
                }}
                    onClick={() => setMobileOpen(false)}
                >
                    <div style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        width: 240,
                        height: '100%',
                        background: 'var(--surface)',
                        borderLeft: '1px solid var(--border)',
                        padding: 24,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        animation: 'slideInRight 0.25s ease',
                    }}
                        onClick={e => e.stopPropagation()}
                    >
                        <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 15, marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
                            📞 SalesDash
                        </div>
                        <NavLink to="/crm" onClick={() => setMobileOpen(false)} style={({ isActive }) => ({ ...navLinkStyle({ isActive }), justifyContent: 'flex-start' })}>
                            📞 CRM
                        </NavLink>
                        <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} style={({ isActive }) => ({ ...navLinkStyle({ isActive }), justifyContent: 'flex-start' })}>
                            📊 Dashboard
                        </NavLink>
                        <div style={{ marginTop: 'auto' }}>
                            <button onClick={handleLogout} style={{ width: '100%', padding: '10px 16px', borderRadius: 10, border: '1px solid rgba(239,68,68,0.25)', background: 'rgba(239,68,68,0.06)', color: '#f87171', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontWeight: 600, fontSize: 13 }}>
                                ← Sair
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
        @media (max-width: 768px) {
          .nav-desktop { display: none !important; }
          .nav-burger   { display: flex !important; }
          .nav-live     { display: none !important; }
          .nav-logout-text { display: none; }
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to   { transform: translateX(0); }
        }
      `}</style>
        </>
    );
}
