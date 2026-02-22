import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CONFIG } from '../config';

/* ── Floating Orb ── */
const Orb = ({ style }) => (
    <div
        style={{
            position: 'absolute',
            borderRadius: '50%',
            filter: 'blur(70px)',
            pointerEvents: 'none',
            ...style,
        }}
    />
);

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [mounted, setMounted] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from?.pathname || '/crm';

    useEffect(() => {
        const t = setTimeout(() => setMounted(true), 50);
        return () => clearTimeout(t);
    }, []);

    const handleLogin = (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        setTimeout(() => {
            if (username === CONFIG.UI_USERNAME && password === CONFIG.UI_PASSWORD) {
                sessionStorage.setItem('auth_token', 'true');
                navigate(from, { replace: true });
            } else {
                setError('Usuário ou senha incorretos.');
                setLoading(false);
                // Shake the form
                const form = document.getElementById('login-card');
                if (form) {
                    form.style.animation = 'none';
                    form.offsetHeight; // reflow
                    form.style.animation = 'shake 0.45s ease';
                }
            }
        }, 600);
    };

    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 20,
                position: 'relative',
                overflow: 'hidden',
            }}
        >
            {/* ── Background Orbs ── */}
            <Orb style={{ width: 420, height: 420, background: 'rgba(124,58,237,0.22)', top: '-80px', left: '-100px', animation: 'float 8s ease-in-out infinite' }} />
            <Orb style={{ width: 320, height: 320, background: 'rgba(6,182,212,0.18)', bottom: '-60px', right: '-60px', animation: 'floatB 10s ease-in-out infinite' }} />
            <Orb style={{ width: 240, height: 240, background: 'rgba(236,72,153,0.14)', top: '40%', right: '5%', animation: 'float 12s ease-in-out infinite 2s' }} />
            <Orb style={{ width: 180, height: 180, background: 'rgba(124,58,237,0.12)', bottom: '20%', left: '8%', animation: 'floatB 9s ease-in-out infinite 1s' }} />

            {/* ── Grid Lines ── */}
            <div style={{
                position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none',
                backgroundImage: 'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)',
                backgroundSize: '48px 48px',
                maskImage: 'radial-gradient(ellipse 70% 80% at 50% 50%, black 30%, transparent 100%)',
            }} />

            {/* ── Card ── */}
            <div
                id="login-card"
                style={{
                    position: 'relative',
                    zIndex: 2,
                    width: '100%',
                    maxWidth: 420,
                    opacity: mounted ? 1 : 0,
                    transform: mounted ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.97)',
                    transition: 'opacity 0.5s ease, transform 0.5s ease',
                }}
            >
                {/* Gradient border wrapper */}
                <div style={{
                    position: 'relative',
                    borderRadius: 24,
                    padding: 1,
                    background: 'linear-gradient(135deg, rgba(124,58,237,0.6) 0%, rgba(6,182,212,0.4) 50%, rgba(236,72,153,0.5) 100%)',
                    boxShadow: '0 0 80px rgba(124,58,237,0.2), 0 0 40px rgba(6,182,212,0.1)',
                }}>
                    <div style={{
                        background: 'rgba(7, 7, 18, 0.95)',
                        borderRadius: 23,
                        padding: '36px 32px',
                        backdropFilter: 'blur(32px)',
                    }}>
                        {/* Logo */}
                        <div style={{ textAlign: 'center', marginBottom: 28 }}>
                            <div style={{
                                width: 56, height: 56, borderRadius: 16, margin: '0 auto 16px',
                                background: 'linear-gradient(135deg, var(--accent), var(--accent3))',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: 26,
                                boxShadow: '0 8px 24px rgba(124,58,237,0.5)',
                            }}>
                                📞
                            </div>
                            <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 22, letterSpacing: -0.5 }}>
                                Sales<span style={{
                                    background: 'linear-gradient(135deg, var(--accent-l), var(--accent3))',
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                    backgroundClip: 'text',
                                }}>Dash</span>
                            </div>
                            <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 4 }}>Acesso restrito ao sistema</div>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            {/* Username */}
                            <div>
                                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 8 }}>
                                    Usuário
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <span style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', fontSize: 15, pointerEvents: 'none', opacity: 0.5 }}>👤</span>
                                    <input
                                        type="text"
                                        autoComplete="username"
                                        placeholder="Seu nome de usuário"
                                        value={username}
                                        onChange={e => setUsername(e.target.value)}
                                        required
                                        style={{
                                            width: '100%',
                                            padding: '12px 14px 12px 40px',
                                            background: 'rgba(255,255,255,0.04)',
                                            border: '1px solid rgba(255,255,255,0.09)',
                                            borderRadius: 12,
                                            color: 'var(--text)',
                                            fontSize: 14,
                                            fontFamily: 'DM Sans, sans-serif',
                                            outline: 'none',
                                            transition: 'border-color 0.2s, box-shadow 0.2s, background 0.2s',
                                        }}
                                        onFocus={e => { e.target.style.borderColor = 'rgba(124,58,237,0.6)'; e.target.style.boxShadow = '0 0 0 3px rgba(124,58,237,0.12)'; e.target.style.background = 'rgba(124,58,237,0.05)'; }}
                                        onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.09)'; e.target.style.boxShadow = 'none'; e.target.style.background = 'rgba(255,255,255,0.04)'; }}
                                    />
                                </div>
                            </div>

                            {/* Password */}
                            <div>
                                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 8 }}>
                                    Senha
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <span style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', fontSize: 15, pointerEvents: 'none', opacity: 0.5 }}>🔒</span>
                                    <input
                                        type={showPass ? 'text' : 'password'}
                                        autoComplete="current-password"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        required
                                        style={{
                                            width: '100%',
                                            padding: '12px 44px 12px 40px',
                                            background: 'rgba(255,255,255,0.04)',
                                            border: '1px solid rgba(255,255,255,0.09)',
                                            borderRadius: 12,
                                            color: 'var(--text)',
                                            fontSize: 14,
                                            fontFamily: 'DM Sans, sans-serif',
                                            outline: 'none',
                                            transition: 'border-color 0.2s, box-shadow 0.2s, background 0.2s',
                                        }}
                                        onFocus={e => { e.target.style.borderColor = 'rgba(124,58,237,0.6)'; e.target.style.boxShadow = '0 0 0 3px rgba(124,58,237,0.12)'; e.target.style.background = 'rgba(124,58,237,0.05)'; }}
                                        onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.09)'; e.target.style.boxShadow = 'none'; e.target.style.background = 'rgba(255,255,255,0.04)'; }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPass(v => !v)}
                                        style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, opacity: 0.5, lineHeight: 1 }}
                                    >
                                        {showPass ? '🙈' : '👁'}
                                    </button>
                                </div>
                            </div>

                            {/* Error */}
                            {error && (
                                <div style={{
                                    padding: '10px 14px',
                                    background: 'rgba(239,68,68,0.08)',
                                    border: '1px solid rgba(239,68,68,0.2)',
                                    borderRadius: 10,
                                    fontSize: 13,
                                    color: '#f87171',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 8,
                                    animation: 'fadeIn 0.3s ease',
                                }}>
                                    ⚠️ {error}
                                </div>
                            )}

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                style={{
                                    width: '100%',
                                    padding: '13px 20px',
                                    marginTop: 4,
                                    border: 'none',
                                    borderRadius: 12,
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                    fontFamily: 'DM Sans, sans-serif',
                                    fontWeight: 700,
                                    fontSize: 14,
                                    color: 'white',
                                    letterSpacing: '0.02em',
                                    position: 'relative',
                                    overflow: 'hidden',
                                    backgroundSize: '200% 200%',
                                    backgroundImage: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 40%, #0891b2 100%)',
                                    animation: 'gradientShift 4s ease infinite',
                                    boxShadow: loading ? 'none' : '0 4px 20px rgba(124,58,237,0.5)',
                                    opacity: loading ? 0.65 : 1,
                                    transition: 'opacity 0.2s, transform 0.15s, box-shadow 0.2s',
                                }}
                                onMouseEnter={e => { if (!loading) { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 8px 28px rgba(124,58,237,0.65)'; } }}
                                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = loading ? 'none' : '0 4px 20px rgba(124,58,237,0.5)'; }}
                            >
                                {loading ? (
                                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                                        <span className="spinning" style={{ display: 'inline-block' }}>↻</span>
                                        Entrando...
                                    </span>
                                ) : '🔐 Acessar Sistema'}
                            </button>
                        </form>

                        <p style={{ textAlign: 'center', fontSize: 11, color: 'var(--muted)', marginTop: 20 }}>
                            Uso restrito e monitorado © {new Date().getFullYear()}
                        </p>
                    </div>
                </div>
            </div>

            <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          15%       { transform: translateX(-8px); }
          30%       { transform: translateX(8px); }
          45%       { transform: translateX(-6px); }
          60%       { transform: translateX(6px); }
          75%       { transform: translateX(-3px); }
          90%       { transform: translateX(3px); }
        }
      `}</style>
        </div>
    );
}
