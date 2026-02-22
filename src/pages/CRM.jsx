import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CONFIG } from '../config';

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const EMPTY_FORM = {
    empresa: '', contato: '', responsavel: '', contatoResponsavel: '', ultimoContato: '',
    agendou: '', site: '', instagram: '', nicho: '', estado: '', cidade: '',
    metaAds: '', googleAds: '', lembrete: 'Inativo', observacao: '', temperatura: '', icp: '',
};

function useToast() {
    const [toasts, setToasts] = useState([]);
    const push = (msg, type = 'success') => {
        const id = Date.now();
        setToasts(t => [...t, { id, msg, type }]);
        setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
    };
    return { toasts, push };
}

function genId() {
    const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    return Array.from({ length: 8 }, () => c[Math.floor(Math.random() * c.length)]).join('');
}

function formatDate(d) {
    if (!d) return '—';
    const parts = String(d).split('T')[0].split('-');
    if (parts.length !== 3) return d;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function matchesMonth(d, filterMonth, filterYear) {
    if (filterMonth === null) return true;
    const dateStr = (d.criadoEm || '').toString().trim();
    if (!dateStr) return false;
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length < 2) return false;
    return parseInt(parts[0]) === filterYear && parseInt(parts[1]) - 1 === filterMonth;
}

export default function CRM() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState({ agendou: false, meta: false, google: false, lembrete: false });
    const [filterMonth, setFilterMonth] = useState(null);
    const [filterYear, setFilterYear] = useState(null);
    const [navMonth, setNavMonth] = useState(new Date().getMonth());
    const [navYear, setNavYear] = useState(new Date().getFullYear());
    const [modal, setModal] = useState({ open: false, isEdit: false, form: EMPTY_FORM, editId: null });
    const [saving, setSaving] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [pendingDelete, setPendingDelete] = useState(null); // { id, empresa }
    const [deleting, setDeleting] = useState(false);
    const { toasts, push } = useToast();

    const loadData = useCallback(async () => {
        setRefreshing(true);
        try {
            const res = await fetch(`${CONFIG.API_BASE_URL}/crm/list`);
            const json = await res.json();
            const rows = (json.data || []).filter(d => d && (d.id || d.empresa));
            const seen = new Set();
            const unique = rows.filter(d => {
                const k = String(d.id || d.empresa || '').trim();
                if (!k || seen.has(k)) return false;
                seen.add(k); return true;
            });
            setData(unique);
        } catch { push('Erro ao carregar dados', 'error'); }
        finally { setRefreshing(false); setLoading(false); }
    }, []);

    useEffect(() => { loadData(); }, [loadData]);

    // ── COPY ──
    const copyToClipboard = (text, label = 'Número') => {
        if (!text) return;
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(() => push(`📋 ${label} copiado!`)).catch(() => fallbackCopy(text, label));
        } else {
            fallbackCopy(text, label);
        }
    };
    const fallbackCopy = (text, label = 'Número') => {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.focus(); ta.select();
        try { document.execCommand('copy'); push(`📋 ${label} copiado!`); } catch { }
        document.body.removeChild(ta);
    };

    // ── MONTH NAV ──
    const goPrevMonth = () => {
        const m = navMonth === 0 ? 11 : navMonth - 1;
        const y = navMonth === 0 ? navYear - 1 : navYear;
        setNavMonth(m); setNavYear(y);
        setFilterMonth(m); setFilterYear(y);
    };
    const goNextMonth = () => {
        const m = navMonth === 11 ? 0 : navMonth + 1;
        const y = navMonth === 11 ? navYear + 1 : navYear;
        setNavMonth(m); setNavYear(y);
        setFilterMonth(m); setFilterYear(y);
    };

    // ── SORT ──
    const sortedData = [...data].sort((a, b) => {
        const ca = Number(a.cadencia) || 0, cb = Number(b.cadencia) || 0;
        if (ca !== cb) return ca - cb;
        return (b.ultimoContato || '') > (a.ultimoContato || '') ? 1 : -1;
    });

    // ── FILTER ──
    const filtered = sortedData.filter(d => {
        if (!matchesMonth(d, filterMonth, filterYear)) return false;
        if (search) {
            const q = search.toLowerCase();
            const txt = [d.empresa, d.responsavel, d.nicho, d.contato, d.cidade, d.estado, d.instagram].map(v => (v || '').toLowerCase()).join(' ');
            if (!txt.includes(q)) return false;
        }
        if (filters.agendou && d.agendou !== 'Sim') return false;
        if (filters.meta && d.metaAds !== 'Anuncia') return false;
        if (filters.google && d.googleAds !== 'Anuncia') return false;
        if (filters.lembrete && d.lembrete !== 'Ativo') return false;
        return true;
    });

    // ── KPIs ──
    const kpiData = filterMonth === null ? data : filtered;
    const kpiTotal = kpiData.length;
    const kpiAg = kpiData.filter(d => d.agendou === 'Sim').length;
    const kpiAgPct = kpiTotal ? Math.round(kpiAg / kpiTotal * 100) : 0;
    const temps = kpiData.filter(d => d.temperatura && !isNaN(Number(d.temperatura))).map(d => Number(d.temperatura));
    const icps = kpiData.filter(d => d.icp && !isNaN(Number(d.icp))).map(d => Number(d.icp));
    const kpiTemp = temps.length ? (temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1) : '—';
    const kpiIcp = icps.length ? (icps.reduce((a, b) => a + b, 0) / icps.length).toFixed(1) : '—';

    // ── CADÊNCIA ──
    const updateCadencia = async (id, delta) => {
        const idx = data.findIndex(d => String(d.id) === String(id));
        if (idx === -1) return;
        const newData = [...data];
        const cur = Number(newData[idx].cadencia) || 0;
        newData[idx] = { ...newData[idx], cadencia: Math.max(0, cur + delta) };
        setData(newData);
        await saveItem(newData[idx], false);
    };

    // ── MODAL ──
    const openAdd = () => setModal({ open: true, isEdit: false, form: { ...EMPTY_FORM }, editId: null });
    const openEdit = (id) => {
        const d = data.find(item => String(item.id) === String(id));
        if (!d) return;
        setModal({
            open: true, isEdit: true, editId: id,
            form: {
                empresa: d.empresa || '', contato: d.contato || '', responsavel: d.responsavel || '',
                contatoResponsavel: d.contatoResponsavel || '', ultimoContato: d.ultimoContato || '',
                agendou: d.agendou || '', site: d.site || '', instagram: d.instagram || '',
                nicho: d.nicho || '', estado: d.estado || '', cidade: d.cidade || '',
                metaAds: d.metaAds || '', googleAds: d.googleAds || '',
                lembrete: d.lembrete || 'Inativo', observacao: d.observacao || '',
                temperatura: d.temperatura || '', icp: d.icp || '',
            }
        });
    };
    const closeModal = () => setModal(m => ({ ...m, open: false }));

    // ── SAVE ──
    const saveItem = async (item, showMsg = true, cb = null) => {
        setSaving(true);
        try {
            const res = await fetch(`${CONFIG.API_BASE_URL}/crm/save`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data: [item] })
            });
            const json = await res.json();
            if (showMsg) push('✅ Salvo com sucesso!');
            if (cb) cb(json.generatedId || null);
        } catch { push('❌ Erro ao salvar.', 'error'); }
        finally { setSaving(false); }
    };

    const handleSave = async () => {
        if (!modal.form.empresa.trim()) { push('⚠️ Nome da empresa é obrigatório', 'warn'); return; }
        const isNew = !modal.isEdit;
        const old = isNew ? null : data.find(d => String(d.id) === String(modal.editId));
        const entry = {
            ...modal.form,
            id: isNew ? '' : String(modal.editId),
            cadencia: isNew ? 0 : (Number(old?.cadencia) || 0),
            criadoEm: isNew ? new Date().toISOString() : (old?.criadoEm || new Date().toISOString()),
            isNew,
        };
        closeModal();
        await saveItem(entry, true, (gId) => {
            if (isNew) {
                entry.id = gId || genId();
                setData(prev => [entry, ...prev]);
            } else {
                setData(prev => prev.map(d => String(d.id) === String(modal.editId) ? { ...d, ...entry } : d));
            }
        });
    };

    // ── DELETE ──
    // Show the custom confirm modal with the exact id+empresa of the clicked row
    const handleDelete = (id, empresa) => {
        setPendingDelete({ id: String(id), empresa: String(empresa || 'este lead') });
    };

    // Called when user clicks "Confirmar" inside the delete modal
    const confirmDelete = async () => {
        if (!pendingDelete) return;
        const { id, empresa } = pendingDelete;
        setPendingDelete(null);
        setDeleting(true);

        // Remove from UI immediately
        const previous = [...data];
        setData(prev => prev.filter(d => String(d.id) !== id));

        try {
            await fetch('https://n8n.mundoai.com.br/webhook/api/crm/delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id }),
            });
            push(`🗑 "${empresa}" removido!`);
        } catch (err) {
            console.error('[DELETE ERROR]', err);
            setData(previous);
            push(`❌ Erro ao remover "${empresa}". Restaurado.`, 'error');
        } finally {
            setDeleting(false);
        }
    };

    const toggleFilter = (key) => {
        setFilters(prev => {
            const next = { agendou: false, meta: false, google: false, lembrete: false };
            next[key] = !prev[key];
            return next;
        });
    };

    const isActiveMonth = filterMonth === navMonth && filterYear === navYear;

    const s = {
        page: { paddingBottom: 40 },
        pageHeader: { display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 24 },
        pageTitle: { fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 24, letterSpacing: -0.5 },
        pageSub: { color: 'var(--muted)', fontSize: 13 },

        kpiRow: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 24 },
        kpiCard: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '18px 20px', position: 'relative', overflow: 'hidden' },
        kpiLabel: { fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.9px', marginBottom: 8, fontWeight: 700 },
        kpiValue: { fontFamily: 'Syne, sans-serif', fontSize: 32, fontWeight: 800, lineHeight: 1 },
        kpiSub: { fontSize: 11, color: 'var(--muted)', marginTop: 5 },

        monthBar: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, flexWrap: 'wrap' },
        monthLabel: { fontSize: 12, color: 'var(--muted)' },
        btnAllMonths: (active) => ({
            padding: '6px 16px', borderRadius: 20, fontSize: 12, fontWeight: 600,
            border: '1px solid ' + (active ? 'var(--accent)' : 'var(--border)'),
            background: active ? 'var(--accent)' : 'var(--surface)',
            color: active ? 'white' : 'var(--muted)',
            cursor: 'pointer', transition: 'all 0.18s', fontFamily: 'DM Sans, sans-serif',
        }),
        monthNav: { display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '4px 10px' },
        monthArrow: { width: 28, height: 28, borderRadius: 7, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s', fontSize: 16 },
        monthNavLabel: (active) => ({ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 13, minWidth: 120, textAlign: 'center', color: active ? 'var(--accent)' : 'var(--text)' }),

        toolbar: { display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' },
        searchWrap: { flex: 1, minWidth: 200, position: 'relative' },
        searchInput: { width: '100%', padding: '9px 14px 9px 36px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text)', fontSize: 13, outline: 'none', fontFamily: 'DM Sans, sans-serif', transition: 'border 0.2s' },
        searchIcon: { position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', fontSize: 14, pointerEvents: 'none', color: 'var(--muted)' },
        chip: (on) => ({
            padding: '8px 14px', background: on ? 'rgba(108,92,231,0.12)' : 'var(--surface)',
            border: '1px solid ' + (on ? 'var(--accent)' : 'var(--border)'),
            borderRadius: 9, color: on ? 'var(--accent)' : 'var(--muted)',
            fontSize: 12, cursor: 'pointer', transition: 'all 0.18s', whiteSpace: 'nowrap',
            fontFamily: 'DM Sans, sans-serif',
        }),

        tableCard: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden' },
        th: { padding: '12px 16px', fontSize: 10, color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', background: 'var(--surface2)', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' },
        td: { padding: '12px 16px', fontSize: 13, verticalAlign: 'middle' },

        cadWrap: { display: 'flex', alignItems: 'center', gap: 5 },
        cadVal: { fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 15, color: 'var(--accent)', minWidth: 20, textAlign: 'center' },
        cadBtn: { width: 22, height: 22, borderRadius: 6, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s', fontSize: 14, lineHeight: 1 },
        delBtn: { width: 30, height: 30, borderRadius: 8, background: 'rgba(255,118,117,0.08)', border: '1px solid rgba(255,118,117,0.15)', color: 'var(--danger)', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s' },

        // Modal
        overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 },
        modalBox: { background: 'var(--surface)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 22, width: '100%', maxWidth: 680, maxHeight: '90vh', overflowY: 'auto', padding: 30, boxShadow: '0 30px 80px rgba(0,0,0,0.5)', animation: 'modalEnter 0.25s ease' },
        formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 },
        formGroup: { display: 'flex', flexDirection: 'column', gap: 5 },
        emoRow: { display: 'flex', gap: 6, flexWrap: 'wrap' },
        emo: (sel) => ({ padding: '7px 11px', borderRadius: 8, background: sel ? 'rgba(108,92,231,0.15)' : 'var(--surface2)', border: '1px solid ' + (sel ? 'var(--accent)' : 'var(--border)'), cursor: 'pointer', fontSize: 15, transition: 'all 0.15s' }),
        modalFooter: { display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 22 },
    };

    return (
        <div style={s.page} className="fade-in">
            {/* Page Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, gap: 16, flexWrap: 'wrap' }}>
                <div style={s.pageHeader}>
                    <h1 style={s.pageTitle}>CRM de Ligações</h1>
                    <p style={s.pageSub}>Gerencie e qualifique suas prospecções.</p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button onClick={loadData} className="btn-ghost" style={{ width: 38, height: 38 }} title="Atualizar">
                        <span className={refreshing ? 'spinning' : ''}>↻</span>
                    </button>
                    <button onClick={openAdd} className="btn-primary">+ Nova Empresa</button>
                </div>
            </div>

            {/* KPIs */}
            <div style={{ ...s.kpiRow, gridTemplateColumns: window.innerWidth < 640 ? '1fr 1fr' : 'repeat(4,1fr)' }}>
                {[
                    { label: 'Total Empresas', value: filtered.length, color: '#a29bfe', sub: 'cadastradas' },
                    { label: 'Agendados', value: kpiAg, color: 'var(--success)', sub: `${kpiAgPct}% do total` },
                    { label: 'Temp. Média', value: kpiTemp, color: 'var(--warning)', sub: 'de 5 possível' },
                    { label: 'ICP Médio', value: kpiIcp, color: 'var(--accent3)', sub: 'de 3 possível' },
                ].map((k, i) => (
                    <div key={i} style={s.kpiCard}>
                        <div style={{ position: 'absolute', bottom: -16, right: -16, width: 70, height: 70, borderRadius: '50%', background: k.color, opacity: 0.06 }} />
                        <div style={s.kpiLabel}>{k.label}</div>
                        <div style={{ ...s.kpiValue, color: k.color }}>{k.value}</div>
                        <div style={s.kpiSub}>{k.sub}</div>
                    </div>
                ))}
            </div>

            {/* Month Filter */}
            <div style={s.monthBar}>
                <span style={s.monthLabel}>📅 Filtrar por:</span>
                <button style={s.btnAllMonths(filterMonth === null)} onClick={() => { setFilterMonth(null); setFilterYear(null); }}>
                    Todos os leads
                </button>
                <div style={s.monthNav}>
                    <button style={s.monthArrow} onClick={goPrevMonth}>‹</button>
                    <span
                        style={s.monthNavLabel(isActiveMonth)}
                        onClick={() => { setFilterMonth(navMonth); setFilterYear(navYear); }}
                    >
                        {MONTHS[navMonth]} {navYear}
                    </span>
                    <button style={s.monthArrow} onClick={goNextMonth}>›</button>
                </div>
                {filterMonth !== null && (
                    <span style={{ fontSize: 11, color: 'var(--muted)', background: 'var(--surface2)', border: '1px solid var(--border)', padding: '4px 10px', borderRadius: 20 }}>
                        {filtered.length} lead{filtered.length !== 1 ? 's' : ''} em {MONTHS[filterMonth]}
                    </span>
                )}
            </div>

            {/* Toolbar */}
            <div style={s.toolbar}>
                <div style={s.searchWrap}>
                    <span style={s.searchIcon}>🔍</span>
                    <input
                        type="text" placeholder="Buscar empresa, nicho, cidade, responsável..."
                        value={search} onChange={e => setSearch(e.target.value)}
                        style={s.searchInput}
                    />
                </div>
                {[
                    { key: 'agendou', label: '✅ Agendados' },
                    { key: 'meta', label: '📣 Meta Ads' },
                    { key: 'google', label: '📣 Google Ads' },
                    { key: 'lembrete', label: '🔔 Lembretes' },
                ].map(({ key, label }) => (
                    <button key={key} style={s.chip(filters[key])} onClick={() => toggleFilter(key)}>{label}</button>
                ))}
                <button style={{ ...s.chip(false), color: 'var(--accent)' }} onClick={() => { setFilters({ agendou: false, meta: false, google: false, lembrete: false }); setSearch(''); }}>
                    ↺ Limpar
                </button>
            </div>

            {/* Table */}
            <div style={s.tableCard}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr>
                                {['Empresa / Nicho', 'Responsável', 'Cadência', 'Último Contato', 'Agendou?', '🌡 Temp.', '⭐ ICP', 'Meta', 'Google', 'Estado', ''].map((h, i) => (
                                    <th key={i} style={s.th}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading && (
                                <tr><td colSpan={11} style={{ padding: 48, textAlign: 'center', color: 'var(--muted)' }}>
                                    <span className="spinning" style={{ display: 'inline-block', fontSize: 22 }}>↻</span>
                                    <div style={{ marginTop: 8 }}>Carregando dados...</div>
                                </td></tr>
                            )}
                            {!loading && filtered.length === 0 && (
                                <tr><td colSpan={11} style={{ padding: 60, textAlign: 'center', color: 'var(--muted)' }}>
                                    <div style={{ fontSize: 32, marginBottom: 8 }}>📭</div>
                                    <div>Nenhum resultado encontrado</div>
                                </td></tr>
                            )}
                            {!loading && filtered.map((d, i) => {
                                const cad = Number(d.cadencia) || 0;
                                const temp = Number(d.temperatura) || 0;
                                const icp = Number(d.icp) || 0;
                                const agBadge = d.agendou === 'Sim'
                                    ? <span className="badge badge-success">✅ Sim</span>
                                    : d.agendou === 'Não'
                                        ? <span className="badge badge-danger">❌ Não</span>
                                        : <span style={{ color: 'var(--muted)' }}>—</span>;
                                const mkBadge = (v) => v === 'Anuncia'
                                    ? <span className="badge badge-success">✅</span>
                                    : v === 'Não Anuncia'
                                        ? <span className="badge badge-danger">❌</span>
                                        : <span style={{ color: 'var(--muted)' }}>—</span>;

                                return (
                                    <tr key={i}
                                        style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer', transition: 'background 0.12s' }}
                                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(108,92,231,0.04)'}
                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                        onClick={() => openEdit(d.id)}
                                    >
                                        <td style={s.td}>
                                            <div style={{ fontWeight: 600, color: 'var(--text)' }}>{d.empresa || '—'}</div>
                                            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{d.nicho || ''}</div>
                                        </td>
                                        <td style={s.td}>
                                            <div>{d.responsavel || '—'}</div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                                                <span style={{ fontSize: 11, color: 'var(--muted)' }}>{d.contato || '—'}</span>
                                                {d.contato && (
                                                    <button
                                                        title="Copiar número"
                                                        onClick={e => { e.stopPropagation(); copyToClipboard(d.contato, 'Número'); }}
                                                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent3)', fontSize: 14, display: 'inline-flex', padding: 2, borderRadius: 4, transition: 'opacity 0.15s' }}
                                                    >
                                                        ⧉
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                        <td style={{ ...s.td, textAlign: 'center' }}>
                                            <div style={s.cadWrap} onClick={e => e.stopPropagation()}>
                                                <button style={s.cadBtn} onClick={() => updateCadencia(d.id, -1)}>−</button>
                                                <span style={s.cadVal}>{cad}</span>
                                                <button style={s.cadBtn} onClick={() => updateCadencia(d.id, 1)}>+</button>
                                            </div>
                                        </td>
                                        <td style={s.td}>{formatDate(d.ultimoContato)}</td>
                                        <td style={s.td}>{agBadge}</td>
                                        <td style={{ ...s.td, fontSize: 16, letterSpacing: 1 }}>{temp > 0 ? '🔥'.repeat(temp) : <span style={{ color: 'var(--muted)' }}>—</span>}</td>
                                        <td style={{ ...s.td, fontSize: 16, letterSpacing: 1 }}>{icp > 0 ? '⭐'.repeat(icp) : <span style={{ color: 'var(--muted)' }}>—</span>}</td>
                                        <td style={s.td}>{mkBadge(d.metaAds)}</td>
                                        <td style={s.td}>{mkBadge(d.googleAds)}</td>
                                        <td style={s.td}>
                                            <div style={{ fontWeight: 500 }}>{d.estado || '—'}</div>
                                            <div style={{ fontSize: 11, color: 'var(--muted)' }}>{d.cidade || ''}</div>
                                        </td>
                                        <td style={{ ...s.td, paddingRight: 12 }} onClick={e => e.stopPropagation()}>
                                            <button
                                                style={s.delBtn}
                                                onClick={e => { e.stopPropagation(); handleDelete(d.id, d.empresa); }}
                                                title={`Remover: ${d.empresa}`}
                                                disabled={deleting}
                                            >🗑</button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                {!loading && filtered.length > 0 && (
                    <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--muted)', display: 'flex', justifyContent: 'space-between' }}>
                        <span>Exibindo <strong style={{ color: 'var(--text)' }}>{filtered.length}</strong> de {data.length} leads</span>
                    </div>
                )}
            </div>

            {/* Modal */}
            {modal.open && (
                <div style={s.overlay} onClick={e => { if (e.target === e.currentTarget) closeModal(); }}>
                    <div style={s.modalBox}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <h2 style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 18 }}>
                                    {modal.isEdit ? 'Editar Empresa' : 'Nova Empresa'}
                                </h2>
                                {modal.isEdit && <span style={{ fontSize: 11, color: 'var(--muted)', background: 'var(--surface2)', padding: '3px 10px', borderRadius: 20, border: '1px solid var(--border)' }}>#{modal.editId}</span>}
                            </div>
                            <button onClick={closeModal} className="btn-ghost" style={{ width: 32, height: 32 }}>✕</button>
                        </div>

                        <div style={s.formGrid}>
                            {[
                                { id: 'empresa', label: 'Nome da Empresa *', type: 'text', placeholder: 'Ex: Agência XYZ', span: 1 },
                                { id: 'contato', label: 'Contato (Tel / WhatsApp)', type: 'tel', placeholder: '(11) 99999-9999', span: 1 },
                                { id: 'responsavel', label: 'Nome Responsável', type: 'text', placeholder: 'João Silva', span: 1 },
                                { id: 'contatoResponsavel', label: 'Contato Responsável', type: 'tel', placeholder: '(11) 99999-9999', span: 1 },
                                { id: 'ultimoContato', label: 'Último Contato', type: 'date', span: 1 },
                                { id: 'agendou', label: 'Agendou?', type: 'select', options: ['', 'Sim', 'Não'], span: 1 },
                                { id: 'site', label: 'Site', type: 'url', placeholder: 'https://...', span: 1 },
                                { id: 'instagram', label: 'Instagram', type: 'text', placeholder: '@usuario', span: 1 },
                                { id: 'nicho', label: 'Nicho', type: 'text', placeholder: 'E-commerce, Saúde...', span: 1 },
                                { id: 'estado', label: 'Estado', type: 'text', placeholder: 'SP', span: 1 },
                                { id: 'cidade', label: 'Cidade', type: 'text', placeholder: 'São Paulo', span: 1 },
                                { id: 'metaAds', label: 'Meta Ads', type: 'select', options: ['', 'Anuncia', 'Não Anuncia'], span: 1 },
                                { id: 'googleAds', label: 'Google Ads', type: 'select', options: ['', 'Anuncia', 'Não Anuncia'], span: 1 },
                                { id: 'lembrete', label: 'Lembrete', type: 'select', options: ['Inativo', 'Ativo'], span: 1 },
                            ].map(field => (
                                <div key={field.id} style={{ ...s.formGroup, gridColumn: field.span === 2 ? 'span 2' : undefined }}>
                                    <label style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 700 }}>{field.label}</label>
                                    {field.type === 'select' ? (
                                        <select className="input-field" value={modal.form[field.id] || ''} onChange={e => setModal(m => ({ ...m, form: { ...m.form, [field.id]: e.target.value } }))}>
                                            {field.options.map(o => <option key={o} value={o}>{o || 'Selecione'}</option>)}
                                        </select>
                                    ) : (
                                        <input type={field.type} className="input-field" placeholder={field.placeholder || ''} value={modal.form[field.id] || ''} onChange={e => setModal(m => ({ ...m, form: { ...m.form, [field.id]: e.target.value } }))} />
                                    )}
                                </div>
                            ))}

                            <div style={{ ...s.formGroup, gridColumn: 'span 2' }}>
                                <label style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 700 }}>Observação</label>
                                <textarea className="input-field" rows={3} placeholder="Notas sobre a ligação..." value={modal.form.observacao || ''} onChange={e => setModal(m => ({ ...m, form: { ...m.form, observacao: e.target.value } }))} style={{ resize: 'vertical' }} />
                            </div>

                            <div style={{ ...s.formGroup, gridColumn: 'span 2' }}>
                                <label style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 700 }}>Temperatura (1–5 🔥)</label>
                                <div style={s.emoRow}>
                                    {['1', '2', '3', '4', '5'].map(v => (
                                        <div key={v} style={s.emo(modal.form.temperatura === v)} onClick={() => setModal(m => ({ ...m, form: { ...m.form, temperatura: m.form.temperatura === v ? '' : v } }))}>
                                            {'🔥'.repeat(Number(v))}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div style={{ ...s.formGroup, gridColumn: 'span 2' }}>
                                <label style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 700 }}>ICP — Perfil Ideal de Cliente (1–3 ⭐)</label>
                                <div style={s.emoRow}>
                                    {['1', '2', '3'].map(v => (
                                        <div key={v} style={s.emo(modal.form.icp === v)} onClick={() => setModal(m => ({ ...m, form: { ...m.form, icp: m.form.icp === v ? '' : v } }))}>
                                            {'⭐'.repeat(Number(v))}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div style={s.modalFooter}>
                            <button onClick={closeModal} className="btn-secondary">Cancelar</button>
                            <button onClick={handleSave} disabled={saving} className="btn-primary">
                                {saving ? '💾 Salvando...' : '💾 Salvar'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Delete Confirm Modal ── */}
            {pendingDelete && (
                <div
                    style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(10px)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
                    onClick={() => setPendingDelete(null)}
                >
                    <div
                        style={{ background: 'var(--surface)', border: '1px solid rgba(255,118,117,0.3)', borderRadius: 18, padding: 28, maxWidth: 400, width: '100%', boxShadow: '0 24px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,118,117,0.1)', animation: 'modalEnter 0.2s ease' }}
                        onClick={e => e.stopPropagation()}
                    >
                        <div style={{ fontSize: 36, marginBottom: 16, textAlign: 'center' }}>🗑️</div>
                        <h3 style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 17, textAlign: 'center', marginBottom: 8 }}>
                            Remover Lead
                        </h3>
                        <p style={{ color: 'var(--muted)', fontSize: 13, textAlign: 'center', marginBottom: 6 }}>
                            Tem certeza que deseja remover:
                        </p>
                        <p style={{ fontWeight: 700, fontSize: 15, textAlign: 'center', color: 'var(--text)', marginBottom: 6 }}>
                            "{pendingDelete.empresa}"
                        </p>
                        <p style={{ color: 'rgba(255,118,117,0.7)', fontSize: 10, textAlign: 'center', marginBottom: 22, fontFamily: 'monospace', letterSpacing: '0.5px' }}>
                            ID: {pendingDelete.id}
                        </p>
                        <div style={{ display: 'flex', gap: 10 }}>
                            <button
                                onClick={() => setPendingDelete(null)}
                                className="btn-secondary"
                                style={{ flex: 1 }}
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={confirmDelete}
                                style={{ flex: 1, padding: '10px 20px', borderRadius: 10, border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, #ff7675, #d63031)', color: 'white', fontFamily: 'DM Sans, sans-serif', fontWeight: 700, fontSize: 14, transition: 'opacity 0.18s' }}
                                onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
                                onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                            >
                                Confirmar Exclusão
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toasts */}
            <div className="toast-container">
                {toasts.map(t => (
                    <div key={t.id} className="toast">{t.msg}</div>
                ))}
            </div>
        </div>
    );
}
