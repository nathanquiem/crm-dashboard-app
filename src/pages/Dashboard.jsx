import React, { useState, useEffect, useCallback } from 'react';
import { CONFIG } from '../config';

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

function useToast() {
    const [toasts, setToasts] = useState([]);
    const push = (msg) => {
        const id = Date.now();
        setToasts(t => [...t, { id, msg }]);
        setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
    };
    return { toasts, push };
}

function getWeekDates(weekBack = 0) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dow = today.getDay();
    const offset = dow === 0 ? 6 : dow - 1;
    const mon = new Date(today);
    mon.setDate(today.getDate() - offset - weekBack * 7);
    return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(mon); d.setDate(mon.getDate() + i);
        return d.toISOString().split('T')[0];
    });
}

function getWeekDatesFromDate(dateStr) {
    const d = new Date(dateStr + 'T12:00:00');
    const dow = d.getDay();
    const offset = dow === 0 ? 6 : dow - 1;
    const mon = new Date(d); mon.setDate(d.getDate() - offset);
    return Array.from({ length: 7 }, (_, i) => {
        const dd = new Date(mon); dd.setDate(mon.getDate() + i);
        return dd.toISOString().split('T')[0];
    });
}

function sumMetrics(arr) {
    return arr.reduce((acc, d) => ({
        ligacoes: acc.ligacoes + (Number(d.ligacoes) || 0),
        empresas: acc.empresas + (Number(d.empresas) || 0),
        conexoes: acc.conexoes + (Number(d.conexoes) || 0),
        decisor: acc.decisor + (Number(d.decisor) || 0),
        reunioesMarcadas: acc.reunioesMarcadas + (Number(d.reunioesMarcadas) || 0),
        reunioesRealizadas: acc.reunioesRealizadas + (Number(d.reunioesRealizadas) || 0),
        vendas: acc.vendas + (Number(d.vendas) || 0),
    }), { ligacoes: 0, empresas: 0, conexoes: 0, decisor: 0, reunioesMarcadas: 0, reunioesRealizadas: 0, vendas: 0 });
}

function pct(a, b) { return b ? (a / b * 100).toFixed(1) + '%' : '—'; }

function formatDate2BR(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function Dashboard() {
    const [allMetrics, setAllMetrics] = useState([]);
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState('week');
    const [mainWeek, setMainWeek] = useState(0);
    const [cmpWeek, setCmpWeek] = useState(null);
    const [cmpDateInput, setCmpDateInput] = useState('');
    const [cmpCustomDate, setCmpCustomDate] = useState(null);
    const [histMode, setHistMode] = useState('week');
    const [histFrom, setHistFrom] = useState('');
    const [histTo, setHistTo] = useState('');
    const [funnelLig, setFunnelLig] = useState(true);
    const [funnelLigMonth, setFunnelLigMonth] = useState(true);
    const [viewMonth, setViewMonth] = useState(new Date().getMonth());
    const [viewYear, setViewYear] = useState(new Date().getFullYear());
    const [cmpMonth, setCmpMonth] = useState(new Date().getMonth() === 0 ? 11 : new Date().getMonth() - 1);
    const [cmpYear, setCmpYear] = useState(new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear());
    const [cmpMonthActive, setCmpMonthActive] = useState(false);
    const [dayModal, setDayModal] = useState({ open: false, date: null });
    const [inputs, setInputs] = useState({ ligacoes: '', empresas: '', conexoes: '', decisor: '', reunioesMarcadas: '', reunioesRealizadas: '', vendas: '' });
    const [saving, setSaving] = useState(false);
    const today = new Date().toISOString().split('T')[0];
    const { toasts, push } = useToast();

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`${CONFIG.API_BASE_URL}/metricas/list`);
            const text = await res.text();
            const json = text ? JSON.parse(text) : {};
            const sorted = (json.data || json || []).map(d => ({
                ...d,
                ligacoes: Number(d.ligacoes) || 0, empresas: Number(d.empresas) || 0,
                conexoes: Number(d.conexoes) || 0, decisor: Number(d.decisor) || 0,
                reunioesMarcadas: Number(d.reunioesMarcadas) || 0, reunioesRealizadas: Number(d.reunioesRealizadas) || 0,
                vendas: Number(d.vendas) || 0,
            })).sort((a, b) => a.data < b.data ? -1 : 1);
            setAllMetrics(sorted);
            const td = sorted.find(m => m.data === today);
            if (td) setInputs({ ligacoes: String(td.ligacoes || ''), empresas: String(td.empresas || ''), conexoes: String(td.conexoes || ''), decisor: String(td.decisor || ''), reunioesMarcadas: String(td.reunioesMarcadas || ''), reunioesRealizadas: String(td.reunioesRealizadas || ''), vendas: String(td.vendas || '') });
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [today]);

    useEffect(() => { loadData(); }, [loadData]);

    const getMetricForDate = (dt) => allMetrics.find(m => m.data === dt) || { ligacoes: 0, empresas: 0, conexoes: 0, decisor: 0, reunioesMarcadas: 0, reunioesRealizadas: 0, vendas: 0 };
    const getWeekData = (wb) => getWeekDates(wb).map(dt => ({ ...getMetricForDate(dt), data: dt }));
    const getCmpWeekData = () => {
        if (cmpCustomDate) return getWeekDatesFromDate(cmpCustomDate).map(dt => ({ ...getMetricForDate(dt), data: dt }));
        if (cmpWeek !== null) return getWeekData(cmpWeek);
        return null;
    };
    const getCmpWeekDates = () => {
        if (cmpCustomDate) return getWeekDatesFromDate(cmpCustomDate);
        if (cmpWeek !== null) return getWeekDates(cmpWeek);
        return null;
    };

    const getMonthData = (y, m) => {
        const prefix = `${y}-${String(m + 1).padStart(2, '0')}`;
        return allMetrics.filter(d => (d.data || '').startsWith(prefix));
    };

    const mainWeekData = getWeekData(mainWeek);
    const mainWeekSum = sumMetrics(mainWeekData);
    const cmpWeekData = getCmpWeekData();
    const cmpWeekSum = cmpWeekData ? sumMetrics(cmpWeekData) : sumMetrics(getWeekData(mainWeek + 1));
    const hasCmp = cmpCustomDate || cmpWeek !== null;

    const saveDay = async () => {
        const entry = {
            data: today,
            ligacoes: Number(inputs.ligacoes) || 0,
            empresas: Number(inputs.empresas) || 0,
            conexoes: Number(inputs.conexoes) || 0,
            decisor: Number(inputs.decisor) || 0,
            reunioesMarcadas: Number(inputs.reunioesMarcadas) || 0,
            reunioesRealizadas: Number(inputs.reunioesRealizadas) || 0,
            vendas: Number(inputs.vendas) || 0,
        };
        const updated = allMetrics.filter(m => m.data !== today);
        updated.push(entry);
        setSaving(true);
        try {
            await fetch(`${CONFIG.API_BASE_URL}/metricas/save`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data: updated }),
            });
            setAllMetrics(updated.sort((a, b) => a.data < b.data ? -1 : 1));
            push('✅ Dados do dia salvos!');
        } catch (err) { console.error(err); push('❌ Erro ao salvar'); }
        finally { setSaving(false); }
    };

    // Funnel
    const renderFunnel = (cur, showLig, monthLabel = null) => {
        const allSteps = [
            { label: '📞 Ligações', val: cur.ligacoes, base: cur.ligacoes, isLig: true },
            { label: '🏢 Empresas', val: cur.empresas, base: cur.ligacoes },
            { label: '🔗 Conexões', val: cur.conexoes, base: cur.empresas },
            { label: '🎯 Cx. Decisor', val: cur.decisor, base: cur.conexoes },
            { label: '📅 R. Marcadas', val: cur.reunioesMarcadas, base: cur.decisor },
            { label: '✅ R. Realizadas', val: cur.reunioesRealizadas, base: cur.reunioesMarcadas },
            { label: '💰 Vendas', val: cur.vendas, base: cur.reunioesRealizadas },
        ];
        const steps = showLig ? allSteps : allSteps.filter(s => !s.isLig);
        const mx = showLig ? (cur.ligacoes || 1) : (cur.empresas || 1);
        return steps.map((s, i) => {
            const w = Math.max(s.val / mx * 100, 1);
            const conv = s.base ? pct(s.val, s.base) : '100%';
            return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 10 }}>
                    <div style={{ width: 160, fontSize: 12, color: 'var(--muted)', flexShrink: 0 }}>{s.label}</div>
                    <div style={{ flex: 1, background: 'var(--surface2)', borderRadius: 20, height: 26, overflow: 'hidden' }}>
                        <div style={{ height: '100%', borderRadius: 20, background: 'linear-gradient(90deg, var(--accent), var(--accent2))', width: `${w}%`, display: 'flex', alignItems: 'center', padding: '0 10px', transition: 'width 0.7s ease', minWidth: 24 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: 'white', whiteSpace: 'nowrap' }}>{s.val}</span>
                        </div>
                    </div>
                    <div style={{ width: 50, textAlign: 'right', fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 13, color: 'var(--accent)', flexShrink: 0 }}>{conv}</div>
                </div>
            );
        });
    };

    // History table
    const renderHistTable = (rows) => {
        if (!rows.length) return <tr><td colSpan={11} style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>Nenhum dado registrado.</td></tr>;
        const sorted = [...rows].sort((a, b) => a.data > b.data ? -1 : 1);
        return sorted.map((d, i) => {
            const isToday = d.data === today;
            const do2 = new Date(d.data + 'T12:00:00');
            const lig = Number(d.ligacoes) || 0, emp = Number(d.empresas) || 0, vend = Number(d.vendas) || 0;
            const c1 = lig ? Math.round(emp / lig * 100) + '%' : '—';
            const c2 = emp ? Math.round(vend / emp * 100) + '%' : '—';
            return (
                <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '10px 14px', fontSize: 12, color: isToday ? 'var(--accent3)' : 'var(--text)', fontWeight: isToday ? 700 : 400 }}>{do2.toLocaleDateString('pt-BR')}</td>
                    <td style={{ padding: '10px 14px', fontSize: 12, color: 'var(--muted)' }}>{DAYS[do2.getDay()]}</td>
                    <td style={{ padding: '10px 14px', fontSize: 12, textAlign: 'right' }}>{lig}</td>
                    <td style={{ padding: '10px 14px', fontSize: 12, textAlign: 'right' }}>{emp}</td>
                    <td style={{ padding: '10px 14px', fontSize: 12, textAlign: 'right' }}>{Number(d.conexoes) || 0}</td>
                    <td style={{ padding: '10px 14px', fontSize: 12, textAlign: 'right' }}>{Number(d.decisor) || 0}</td>
                    <td style={{ padding: '10px 14px', fontSize: 12, textAlign: 'right' }}>{Number(d.reunioesMarcadas) || 0}</td>
                    <td style={{ padding: '10px 14px', fontSize: 12, textAlign: 'right' }}>{Number(d.reunioesRealizadas) || 0}</td>
                    <td style={{ padding: '10px 14px', fontSize: 12, textAlign: 'right' }}>{vend}</td>
                    <td style={{ padding: '10px 14px' }}><span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: 'rgba(108,92,231,0.1)', color: '#a29bfe' }}>{c1}</span></td>
                    <td style={{ padding: '10px 14px' }}><span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: 'rgba(85,239,196,0.1)', color: 'var(--success)' }}>{c2}</span></td>
                </tr>
            );
        });
    };

    const s = {
        section: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 22, marginBottom: 24 },
        secTitle: { fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 },
        bigRow: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 24 },
        bigCard: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '18px 20px', position: 'relative', overflow: 'hidden', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'default' },
        weekGrid: { display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 10, marginBottom: 24 },
        dayCard: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: '14px 10px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.15s' },
        pill: (active, color = 'var(--accent)') => ({
            padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600,
            border: '1px solid ' + (active ? color : 'var(--border)'),
            background: active ? color : 'var(--surface)',
            color: active ? 'white' : 'var(--muted)',
            cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', transition: 'all 0.18s',
        }),
        th: { padding: '11px 14px', fontSize: 10, color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.7px', background: 'var(--surface2)', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' },
        inputBox: { background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 8px', textAlign: 'center', color: 'var(--text)', fontFamily: 'Syne, sans-serif', fontSize: 24, fontWeight: 800, outline: 'none', transition: 'border 0.2s', width: '100%' },
        monthCalGrid: { display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 6 },
    };

    const BigStat = ({ label, val, prev, color, icon }) => {
        const delta = prev ? ((val - prev) / prev * 100).toFixed(1) : null;
        const isUp = delta !== null && Number(delta) >= 0;
        return (
            <div style={s.bigCard}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.3)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}
            >
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, background: color, opacity: 0.7 }} />
                <div style={{ fontSize: 28, marginBottom: 12, width: 38, height: 38, borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</div>
                <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.9px', marginBottom: 6, fontWeight: 700 }}>{label}</div>
                <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 36, fontWeight: 800, color, lineHeight: 1, marginBottom: 8 }}>{val}</div>
                {delta !== null ? (
                    <div style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ padding: '2px 8px', borderRadius: 20, fontWeight: 700, fontSize: 10, background: isUp ? 'rgba(85,239,196,0.12)' : 'rgba(255,118,117,0.12)', color: isUp ? 'var(--success)' : 'var(--danger)' }}>
                            {isUp ? '▲' : '▼'} {Math.abs(delta)}%
                        </span>
                        <span style={{ color: 'var(--muted)' }}>vs {hasCmp ? 'comparação' : 'sem. ant.'}</span>
                    </div>
                ) : <div style={{ fontSize: 11, color: 'var(--muted)' }}>Sem dados anteriores</div>}
            </div>
        );
    };

    // Month view
    const mData = getMonthData(viewYear, viewMonth);
    const mSum = sumMetrics(mData);
    const cmpMData = cmpMonthActive ? getMonthData(cmpYear, cmpMonth) : getMonthData(viewMonth === 0 ? viewYear - 1 : viewYear, viewMonth === 0 ? 11 : viewMonth - 1);
    const cmpMSum = sumMetrics(cmpMData);
    const cmpMLbl = cmpMonthActive ? `${MONTHS[cmpMonth].slice(0, 3)} ${cmpYear}` : 'mês anterior';

    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const startOff = firstDow === 0 ? 6 : firstDow - 1;

    const histRows = histMode === 'week'
        ? allMetrics.filter(m => getWeekDates(mainWeek).includes(m.data))
        : allMetrics.filter(m => (!histFrom || m.data >= histFrom) && (!histTo || m.data <= histTo));

    return (
        <div style={{ paddingBottom: 60 }} className="fade-in">
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, gap: 16, flexWrap: 'wrap' }}>
                <div>
                    <h1 style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 24, letterSpacing: -0.5 }}>
                        Painel de Métricas
                    </h1>
                    <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
                        📅 {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                    </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10 }}>
                        <span className="pulse-dot" />
                        <span style={{ fontSize: 12, color: 'var(--muted)' }}>Ao Vivo</span>
                    </div>
                    <button onClick={loadData} className="btn-ghost" style={{ width: 38, height: 38 }} title="Atualizar">
                        <span className={loading ? 'spinning' : ''}>↻</span>
                    </button>
                </div>
            </div>

            {/* Input Card */}
            <div style={{ ...s.section, borderLeft: '3px solid var(--accent3)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
                    <div style={s.secTitle}>
                        📝 Registrar Hoje
                        <span style={{ fontSize: 11, color: 'var(--accent3)', background: 'rgba(0,206,201,0.1)', border: '1px solid rgba(0,206,201,0.2)', padding: '3px 10px', borderRadius: 20, fontFamily: 'DM Sans, sans-serif', fontWeight: 500 }}>
                            {new Date().toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}
                        </span>
                    </div>
                    <button onClick={saveDay} disabled={saving} className="btn-primary" style={{ background: 'linear-gradient(135deg, var(--accent3), var(--accent))', boxShadow: '0 4px 14px rgba(0,206,201,0.25)' }}>
                        {saving ? <>↻ Salvando...</> : <>💾 Salvar Dia</>}
                    </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 12 }}>
                    {[
                        { key: 'ligacoes', icon: '📞', label: 'Ligações' },
                        { key: 'empresas', icon: '🏢', label: 'Empresas' },
                        { key: 'conexoes', icon: '🔗', label: 'Conexões' },
                        { key: 'decisor', icon: '🎯', label: 'Cx Decisor' },
                        { key: 'reunioesMarcadas', icon: '📅', label: 'R. Marcadas' },
                        { key: 'reunioesRealizadas', icon: '✅', label: 'R. Realizadas' },
                        { key: 'vendas', icon: '💰', label: 'Vendas' },
                    ].map(f => (
                        <div key={f.key} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                            <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.7px', fontWeight: 600 }}>{f.icon} {f.label}</div>
                            <input type="number" min={0} placeholder="0" value={inputs[f.key]}
                                onChange={e => setInputs(p => ({ ...p, [f.key]: e.target.value }))}
                                style={s.inputBox}
                                onFocus={e => { e.target.style.borderColor = 'var(--accent3)'; }}
                                onBlur={e => { e.target.style.borderColor = 'var(--border)'; }}
                            />
                        </div>
                    ))}
                </div>
            </div>

            {/* View Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--surface2)', padding: 4, borderRadius: 12, width: 'fit-content', marginBottom: 20 }}>
                {[{ id: 'week', label: '📅 Visão Semanal' }, { id: 'month', label: '🗓 Visão Mensal' }].map(v => (
                    <button key={v.id} onClick={() => setView(v.id)}
                        style={{ padding: '8px 20px', borderRadius: 8, fontSize: 12, fontWeight: 600, border: 'none', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', transition: 'all 0.18s', background: view === v.id ? 'var(--surface)' : 'transparent', color: view === v.id ? 'var(--accent3)' : 'var(--muted)', boxShadow: view === v.id ? '0 1px 4px rgba(0,0,0,0.3)' : 'none' }}>
                        {v.label}
                    </button>
                ))}
            </div>

            {/* ══ WEEK VIEW ══ */}
            {view === 'week' && (
                <>
                    {/* Big Stats */}
                    <div style={s.bigRow}>
                        <BigStat label="Ligações" val={mainWeekSum.ligacoes} prev={cmpWeekSum.ligacoes} color="#a29bfe" icon="📞" />
                        <BigStat label="Conexões" val={mainWeekSum.conexoes} prev={cmpWeekSum.conexoes} color="var(--info)" icon="🔗" />
                        <BigStat label="R. Marcadas" val={mainWeekSum.reunioesMarcadas} prev={cmpWeekSum.reunioesMarcadas} color="var(--accent3)" icon="📅" />
                        <BigStat label="Vendas" val={mainWeekSum.vendas} prev={cmpWeekSum.vendas} color="var(--warning)" icon="💰" />
                    </div>

                    {/* Week selectors */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 12, color: 'var(--muted)' }}>📅 Semana:</span>
                        {[{ w: 0, l: 'Esta semana' }, { w: 1, l: '−1 sem' }, { w: 2, l: '−2 sem' }, { w: 3, l: '−3 sem' }].map(o => (
                            <button key={o.w} style={s.pill(mainWeek === o.w)} onClick={() => setMainWeek(o.w)}>{o.l}</button>
                        ))}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 12, color: 'var(--muted)' }}>🔄 Comparar:</span>
                        {[{ w: 1, l: '−1 sem' }, { w: 2, l: '−2 sem' }, { w: 3, l: '−3 sem' }].map(o => (
                            <button key={o.w} style={s.pill(cmpWeek === o.w && !cmpCustomDate, 'var(--accent2)')} onClick={() => { setCmpWeek(o.w); setCmpCustomDate(null); setCmpDateInput(''); }}>{o.l}</button>
                        ))}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '6px 10px' }}>
                            <span style={{ fontSize: 11, color: 'var(--muted)', whiteSpace: 'nowrap' }}>📆 Semana do dia:</span>
                            <input type="date" value={cmpDateInput} onChange={e => setCmpDateInput(e.target.value)} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 7, padding: '4px 8px', color: 'var(--text)', fontSize: 11, outline: 'none' }} />
                            <button className="btn-primary" style={{ padding: '4px 12px', fontSize: 11, boxShadow: 'none' }} onClick={() => { if (cmpDateInput) { setCmpCustomDate(cmpDateInput); setCmpWeek(null); } }}>Comparar</button>
                            <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => { setCmpWeek(null); setCmpCustomDate(null); setCmpDateInput(''); }}>✕</button>
                        </div>
                    </div>

                    {/* Week Day Cards */}
                    <div style={s.weekGrid}>
                        {getWeekDates(mainWeek).map((dt, i) => {
                            const dm = getMetricForDate(dt);
                            const isToday = dt === today;
                            const cmpDates = getCmpWeekDates();
                            const cdm = cmpDates ? getMetricForDate(cmpDates[i]) : null;
                            const cd2 = cmpDates ? new Date(cmpDates[i] + 'T12:00:00') : null;
                            const do2 = new Date(dt + 'T12:00:00');
                            return (
                                <div key={dt}
                                    style={{ ...s.dayCard, borderColor: isToday ? 'var(--accent3)' : 'var(--border)', boxShadow: isToday ? '0 0 0 1px rgba(0,206,201,0.3)' : 'none' }}
                                    onClick={() => setDayModal({ open: true, date: dt })}
                                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(108,92,231,0.07)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                                    onMouseLeave={e => { e.currentTarget.style.background = 'var(--surface)'; e.currentTarget.style.transform = ''; }}
                                >
                                    <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.7px', marginBottom: 3 }}>{DAYS[do2.getDay()]}</div>
                                    <div style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 10 }}>{do2.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</div>
                                    {[
                                        { k: 'ligacoes', label: '📞 Lig.', color: 'var(--accent)' },
                                        { k: 'conexoes', label: '🔗 Cone.', color: 'var(--info)' },
                                        { k: 'reunioesMarcadas', label: '📅 R.Marc.', color: 'var(--accent3)' },
                                        { k: 'vendas', label: '💰 Venda', color: 'var(--success)' },
                                    ].map(metric => (
                                        <div key={metric.k} style={{ marginBottom: 7 }}>
                                            <div style={{ fontSize: 9, color: 'var(--muted)', textTransform: 'uppercase' }}>{metric.label}</div>
                                            <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 17, color: metric.color }}>{dm[metric.k] || 0}</div>
                                        </div>
                                    ))}
                                    {cdm && (
                                        <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                                            <div style={{ fontSize: 9, color: 'var(--accent2)' }}>vs {cd2.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</div>
                                            <div style={{ fontSize: 10, color: 'var(--muted)' }}>📞{cdm.ligacoes} 🔗{cdm.conexoes} 📅{cdm.reunioesMarcadas} 💰{cdm.vendas}</div>
                                        </div>
                                    )}
                                    {isToday && <div style={{ fontSize: 9, color: 'var(--accent3)', fontWeight: 700, marginTop: 6, letterSpacing: '0.5px' }}>● HOJE</div>}
                                </div>
                            );
                        })}
                    </div>

                    {/* Funnel */}
                    <div style={s.section}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                            <div style={s.secTitle}>🔽 Funil de Conversão — Semana</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: 11, color: 'var(--muted)' }}>Incluir Ligações:</span>
                                <button onClick={() => setFunnelLig(v => !v)}
                                    style={{ padding: '5px 14px', borderRadius: 20, fontSize: 11, fontWeight: 600, border: '1px solid ' + (funnelLig ? 'var(--accent)' : 'var(--border)'), background: funnelLig ? 'rgba(108,92,231,0.12)' : 'var(--surface2)', color: funnelLig ? 'var(--accent)' : 'var(--muted)', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', transition: 'all 0.18s' }}>
                                    📞 {funnelLig ? 'Ativo' : 'Inativo'}
                                </button>
                            </div>
                        </div>
                        {renderFunnel(mainWeekSum, funnelLig)}
                    </div>

                    {/* History */}
                    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden' }}>
                        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', gap: 4, background: 'var(--surface2)', padding: 3, borderRadius: 9 }}>
                                {[{ id: 'week', l: 'Histórico Semana' }, { id: 'all', l: 'Histórico Completo' }].map(t => (
                                    <button key={t.id} onClick={() => setHistMode(t.id)}
                                        style={{ padding: '6px 14px', borderRadius: 6, fontSize: 11, fontWeight: 600, border: 'none', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', background: histMode === t.id ? 'var(--surface)' : 'transparent', color: histMode === t.id ? 'var(--text)' : 'var(--muted)', boxShadow: histMode === t.id ? '0 1px 3px rgba(0,0,0,0.3)' : 'none', transition: 'all 0.15s' }}>
                                        {t.l}
                                    </button>
                                ))}
                            </div>
                            {histMode === 'all' && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 'auto', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: 11, color: 'var(--muted)' }}>De:</span>
                                    <input type="date" value={histFrom} onChange={e => setHistFrom(e.target.value)} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 7, padding: '5px 8px', color: 'var(--text)', fontSize: 11, outline: 'none' }} />
                                    <span style={{ fontSize: 11, color: 'var(--muted)' }}>Até:</span>
                                    <input type="date" value={histTo} onChange={e => setHistTo(e.target.value)} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 7, padding: '5px 8px', color: 'var(--text)', fontSize: 11, outline: 'none' }} />
                                    <button onClick={() => { setHistFrom(''); setHistTo(''); }} className="btn-ghost" style={{ padding: '5px 10px', fontSize: 11 }}>✕</button>
                                </div>
                            )}
                        </div>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr>
                                        {['Data', 'Dia', '📞 Lig.', '🏢 Emp.', '🔗 Cone.', '🎯 Dec.', '📅 R.Marc.', '✅ R.Real.', '💰 Venda', 'Lig→Emp', 'Emp→Venda'].map((h, i) => (
                                            <th key={i} style={s.th}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>{renderHistTable(histRows)}</tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {/* ══ MONTH VIEW ══ */}
            {view === 'month' && (
                <>
                    {/* Month Nav */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '6px 10px' }}>
                            <button onClick={() => { const m = viewMonth === 0 ? 11 : viewMonth - 1; const y = viewMonth === 0 ? viewYear - 1 : viewYear; setViewMonth(m); setViewYear(y); }} style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>‹</button>
                            <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 14, minWidth: 130, textAlign: 'center' }}>{MONTHS[viewMonth]} {viewYear}</span>
                            <button onClick={() => { const m = viewMonth === 11 ? 0 : viewMonth + 1; const y = viewMonth === 11 ? viewYear + 1 : viewYear; setViewMonth(m); setViewYear(y); }} style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>›</button>
                        </div>
                        <button onClick={() => { setViewMonth(new Date().getMonth()); setViewYear(new Date().getFullYear()); }} style={{ padding: '7px 16px', borderRadius: 20, fontSize: 12, fontWeight: 600, border: '1px solid rgba(0,206,201,0.3)', cursor: 'pointer', background: 'rgba(0,206,201,0.08)', color: 'var(--accent3)', fontFamily: 'DM Sans, sans-serif', transition: 'all 0.18s' }}>Mês atual</button>
                        {/* Compare month */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '6px 10px' }}>
                            <span style={{ fontSize: 11, color: 'var(--muted)', whiteSpace: 'nowrap' }}>🔄 Comparar:</span>
                            <button onClick={() => { const m = cmpMonth === 0 ? 11 : cmpMonth - 1; const y = cmpMonth === 0 ? cmpYear - 1 : cmpYear; setCmpMonth(m); setCmpYear(y); }} style={{ width: 24, height: 24, borderRadius: 6, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>‹</button>
                            <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 12, minWidth: 110, textAlign: 'center', color: 'var(--accent2)' }}>{MONTHS[cmpMonth].slice(0, 3)} {cmpYear}</span>
                            <button onClick={() => { const m = cmpMonth === 11 ? 0 : cmpMonth + 1; const y = cmpMonth === 11 ? cmpYear + 1 : cmpYear; setCmpMonth(m); setCmpYear(y); }} style={{ width: 24, height: 24, borderRadius: 6, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>›</button>
                            <button onClick={() => setCmpMonthActive(v => !v)} style={{ padding: '5px 12px', borderRadius: 7, fontSize: 11, fontWeight: 600, border: '1px solid ' + (cmpMonthActive ? 'var(--accent2)' : 'var(--border)'), background: cmpMonthActive ? 'var(--accent2)' : 'var(--surface2)', color: cmpMonthActive ? 'white' : 'var(--muted)', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', transition: 'all 0.18s' }}>
                                {cmpMonthActive ? 'Desativar' : 'Ativar'}
                            </button>
                        </div>
                    </div>

                    {/* Month KPIs */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 24 }}>
                        {[
                            { label: 'Ligações no Mês', val: mSum.ligacoes, prev: cmpMSum.ligacoes, c: '#a29bfe' },
                            { label: 'Conexões', val: mSum.conexoes, prev: cmpMSum.conexoes, c: 'var(--info)' },
                            { label: 'R. Realizadas', val: mSum.reunioesRealizadas, prev: cmpMSum.reunioesRealizadas, c: 'var(--success)' },
                            { label: 'Vendas', val: mSum.vendas, prev: cmpMSum.vendas, c: 'var(--warning)' },
                        ].map((stat, i) => {
                            const delta = stat.prev ? ((stat.val - stat.prev) / stat.prev * 100).toFixed(1) : null;
                            const isUp = delta !== null && Number(delta) >= 0;
                            const days = mData.length;
                            return (
                                <div key={i} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: 18, position: 'relative', overflow: 'hidden', transition: 'transform 0.2s' }}
                                    onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                                    onMouseLeave={e => e.currentTarget.style.transform = ''}
                                >
                                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, background: stat.c, opacity: 0.7 }} />
                                    <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 8, fontWeight: 700 }}>{stat.label}</div>
                                    <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 28, fontWeight: 800, color: stat.c }}>{stat.val}</div>
                                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Média/dia: {days ? (stat.val / days).toFixed(1) : 0}</div>
                                    {delta !== null && <div style={{ fontSize: 11, marginTop: 4, color: isUp ? 'var(--success)' : 'var(--danger)' }}>{isUp ? '▲' : '▼'} {Math.abs(delta)}% vs {cmpMLbl}</div>}
                                </div>
                            );
                        })}
                    </div>

                    {/* Month Funnel */}
                    <div style={s.section}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                            <div style={s.secTitle}>🔽 Funil de Conversão — Mês</div>
                            <button onClick={() => setFunnelLigMonth(v => !v)}
                                style={{ padding: '5px 14px', borderRadius: 20, fontSize: 11, fontWeight: 600, border: '1px solid ' + (funnelLigMonth ? 'var(--accent)' : 'var(--border)'), background: funnelLigMonth ? 'rgba(108,92,231,0.12)' : 'var(--surface2)', color: funnelLigMonth ? 'var(--accent)' : 'var(--muted)', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', transition: 'all 0.18s' }}>
                                📞 {funnelLigMonth ? 'Ativo' : 'Inativo'}
                            </button>
                        </div>
                        {renderFunnel(mSum, funnelLigMonth)}
                    </div>

                    {/* Month Calendar */}
                    <div style={s.section}>
                        <div style={s.secTitle}>📆 Calendário do Mês</div>
                        <div style={s.monthCalGrid}>
                            {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(d => (
                                <div key={d} style={{ textAlign: 'center', fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.7px', padding: '6px 0', fontWeight: 600 }}>{d}</div>
                            ))}
                            {Array.from({ length: startOff }, (_, i) => <div key={`e${i}`} />)}
                            {Array.from({ length: daysInMonth }, (_, i) => {
                                const day = i + 1;
                                const dtStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                const dd = mData.find(m => m.data === dtStr);
                                const isToday = dtStr === today;
                                return (
                                    <div key={day}
                                        style={{ background: 'var(--surface)', border: '1px solid ' + (isToday ? 'var(--accent3)' : 'var(--border)'), borderRadius: 10, padding: '8px 6px', textAlign: 'center', minHeight: 80, cursor: dd ? 'pointer' : 'default', transition: 'all 0.15s', boxShadow: isToday ? '0 0 0 1px rgba(0,206,201,0.25)' : 'none' }}
                                        onClick={() => dd && setDayModal({ open: true, date: dtStr })}
                                        onMouseEnter={e => { if (dd) { e.currentTarget.style.background = 'rgba(108,92,231,0.06)'; } }}
                                        onMouseLeave={e => { e.currentTarget.style.background = 'var(--surface)'; }}
                                    >
                                        <div style={{ fontSize: 11, color: isToday ? 'var(--accent3)' : 'var(--muted)', marginBottom: 5, fontWeight: 600 }}>{day}</div>
                                        {dd && <>
                                            <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 14, color: 'var(--accent)' }}>{dd.ligacoes}</div>
                                            <div style={{ fontSize: 9, color: 'var(--muted)', marginTop: 1, marginBottom: 3 }}>lig.</div>
                                            {dd.reunioesRealizadas > 0 && <>
                                                <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 12, color: 'var(--accent3)' }}>{dd.reunioesRealizadas}</div>
                                                <div style={{ fontSize: 9, color: 'var(--muted)', marginBottom: 2 }}>reun.</div>
                                            </>}
                                            {dd.vendas > 0 && <>
                                                <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 12, color: 'var(--success)' }}>{dd.vendas}</div>
                                                <div style={{ fontSize: 9, color: 'var(--muted)' }}>venda</div>
                                            </>}
                                        </>}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Month History Table */}
                    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden' }}>
                        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
                            <h3 style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 14 }}>📋 Registros de {MONTHS[viewMonth]} {viewYear}</h3>
                        </div>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr>{['Data', 'Dia', '📞 Lig.', '🏢 Emp.', '🔗 Cone.', '🎯 Dec.', '📅 R.Marc.', '✅ R.Real.', '💰 Venda', 'Lig→Emp', 'Emp→Venda'].map((h, i) => <th key={i} style={s.th}>{h}</th>)}</tr>
                                </thead>
                                <tbody>{renderHistTable(mData)}</tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {/* Day Modal */}
            {dayModal.open && dayModal.date && (() => {
                const dm = getMetricForDate(dayModal.date);
                const isToday = dayModal.date === today;
                const do2 = new Date(dayModal.date + 'T12:00:00');
                const metrics = [
                    { label: '📞 Ligações', val: dm.ligacoes, c: '#a29bfe' },
                    { label: '🏢 Empresas', val: dm.empresas, c: 'var(--info)' },
                    { label: '🔗 Conexões', val: dm.conexoes, c: 'var(--info)' },
                    { label: '🎯 Cx. Decisor', val: dm.decisor, c: 'var(--accent3)' },
                    { label: '📅 R. Marcadas', val: dm.reunioesMarcadas, c: 'var(--accent3)' },
                    { label: '✅ R. Realizadas', val: dm.reunioesRealizadas, c: 'var(--success)' },
                    { label: '💰 Vendas', val: dm.vendas, c: 'var(--warning)' },
                    { label: '📊 Emp→Venda', val: dm.empresas ? Math.round(dm.vendas / dm.empresas * 100) + '%' : '—', c: 'var(--accent)' },
                ];
                return (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
                        onClick={e => { if (e.target === e.currentTarget) setDayModal({ open: false, date: null }); }}>
                        <div style={{ background: 'var(--surface)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 22, width: '100%', maxWidth: 500, padding: 30, boxShadow: '0 30px 80px rgba(0,0,0,0.5)', animation: 'modalEnter 0.25s ease' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
                                <div>
                                    <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 17 }}>
                                        {DAYS[do2.getDay()]}, {do2.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })}
                                    </div>
                                    <span style={{ fontSize: 11, color: isToday ? 'var(--accent3)' : 'var(--muted)' }}>{isToday ? '● Hoje' : do2.toLocaleDateString('pt-BR')}</span>
                                </div>
                                <button onClick={() => setDayModal({ open: false, date: null })} className="btn-ghost" style={{ width: 32, height: 32 }}>✕</button>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                {metrics.map((m, i) => (
                                    <div key={i} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 16px', position: 'relative', overflow: 'hidden' }}>
                                        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, background: m.c, opacity: 0.6 }} />
                                        <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.7px', marginBottom: 6, fontWeight: 700 }}>{m.label}</div>
                                        <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 28, fontWeight: 800, color: m.c }}>{m.val}</div>
                                    </div>
                                ))}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 22 }}>
                                <button onClick={() => setDayModal({ open: false, date: null })} className="btn-secondary">Fechar</button>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* Toasts */}
            <div className="toast-container">
                {toasts.map(t => <div key={t.id} className="toast">{t.msg}</div>)}
            </div>
        </div>
    );
}
