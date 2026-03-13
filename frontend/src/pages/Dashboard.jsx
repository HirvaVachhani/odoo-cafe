
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import {
    MoreVertical,
    Plus,
    LogOut,
    Monitor
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const POSCard = ({ sessionInfo, onOpenSession, onCloseSession, onSettings, onDelete }) => {
    const [showMenu, setShowMenu] = useState(false);
    const navigate = useNavigate();

    return (
        <div className="glass-card w-full max-w-2xl relative group flex flex-col justify-between overflow-hidden">
            {/* Gradient Accent Top */}
            <div className="h-1 w-full bg-gradient-to-r from-purple-500 to-pink-500"></div>

            <div className="p-6">
                <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/5 rounded-lg border border-white/10">
                            <Monitor className="text-purple-300" size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white tracking-wide">{sessionInfo.title || 'Odoo Cafe'}</h2>
                            <p className="text-xs text-purple-200/50 uppercase tracking-widest font-semibold mt-0.5">Point of Sale</p>
                        </div>
                    </div>

                    <div className="relative z-20">
                        <button onClick={() => setShowMenu(!showMenu)} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 transition-colors">
                            <MoreVertical size={20} />
                        </button>

                        {showMenu && (
                            <div className="absolute right-0 top-full mt-2 w-48 glass-panel shadow-2xl z-50 py-1 overflow-hidden animate-fade-in">
                                <button onClick={() => { setShowMenu(false); onSettings(); }} className="block w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-purple-600/20 hover:text-white transition-colors border-l-2 border-transparent hover:border-purple-500">
                                    Settings
                                </button>
                                <button onClick={() => window.open('/kitchen', '_blank')} className="block w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-purple-600/20 hover:text-white transition-colors border-l-2 border-transparent hover:border-purple-500">
                                    Kitchen Display
                                </button>
                                <button onClick={() => window.open('/order-display', '_blank')} className="block w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-purple-600/20 hover:text-white transition-colors border-l-2 border-transparent hover:border-purple-500">
                                    Status Board
                                </button>
                                <div className="border-t border-white/10 my-1"></div>
                                <button onClick={() => { setShowMenu(false); onDelete(); }} className="block w-full text-left px-4 py-2 text-sm text-red-300 hover:bg-red-900/20 hover:text-red-200 transition-colors border-l-2 border-transparent hover:border-red-500">
                                    Delete
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex justify-between items-end mt-4">
                    <div className="flex gap-3">
                        <button
                            onClick={onOpenSession}
                            className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all shadow-lg active:scale-95 ${sessionInfo.isActive
                                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-purple-900/30'
                                : 'bg-white/10 hover:bg-white/20 text-white border border-white/10'}`}
                        >
                            {sessionInfo.isActive ? 'Resume Session' : 'New Session'}
                        </button>

                        {sessionInfo.isActive && (
                            <button
                                onClick={onCloseSession}
                                className="px-4 py-2.5 rounded-lg text-sm font-bold transition-all bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20"
                            >
                                Close
                            </button>
                        )}
                    </div>

                    <div className="text-right text-xs font-mono text-gray-400 bg-black/20 px-3 py-2 rounded-lg border border-white/5">
                        <div className="mb-1 flex justify-between gap-4">
                            <span>Last Open:</span> <span className="text-gray-200">{sessionInfo.lastDate || 'Never'}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                            <span>Revenue:</span> <span className="text-green-400 font-bold">₹{sessionInfo.lastSale || '0'}</span>
                        </div>
                    </div>
                </div>
            </div>
            {sessionInfo.isActive && (
                <div className="absolute top-4 right-14 flex items-center gap-1.5 px-2 py-1 bg-green-500/10 border border-green-500/20 rounded-full">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-[10px] font-bold text-green-400 tracking-wider">LIVE</span>
                </div>
            )}
        </div>
    );
};

const SettingsPopup = ({ isOpen, onClose, config, onSave, onNew }) => {
    if (!isOpen || !config) return null;

    const [localConfig, setLocalConfig] = useState(config);

    useEffect(() => {
        setLocalConfig(config);
    }, [config]);

    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center backdrop-blur-md animate-fade-in">
            <div className="glass-panel w-full max-w-3xl overflow-hidden shadow-2xl shadow-purple-900/20">
                <div className="px-8 py-6 flex justify-between items-center border-b border-white/10 bg-white/5">
                    <div className="flex items-center gap-4">
                        <span className="text-gray-400 font-medium">Config /</span>
                        <input
                            value={localConfig.name || ''}
                            onChange={e => setLocalConfig({ ...localConfig, name: e.target.value })}
                            placeholder="Terminal Name"
                            className="bg-transparent text-white text-xl font-bold border-b-2 border-transparent focus:border-purple-500 outline-none w-64 placeholder-white/20 transition-colors"
                        />
                    </div>
                    <button
                        onClick={onNew}
                        className="text-purple-300 hover:text-white flex items-center text-sm font-bold transition-colors bg-purple-500/10 px-3 py-1.5 rounded-lg border border-purple-500/20 hover:bg-purple-500/20"
                    >
                        <Plus size={16} className="mr-1" /> CREATE NEW
                    </button>
                </div>

                <div className="p-8 space-y-8">
                    {/* Features Grid */}
                    <div className="grid grid-cols-2 gap-6">
                        <div className="p-5 rounded-xl bg-white/5 border border-white/10 hover:border-purple-500/30 transition-colors">
                            <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider mb-4 border-b border-white/5 pb-2">Payment Methods</h3>
                            <div className="space-y-4">
                                <label className="flex items-center space-x-3 cursor-pointer group">
                                    <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${localConfig.cash_enabled ? 'bg-purple-600 border-purple-600' : 'border-gray-500 bg-transparent'}`}>
                                        {localConfig.cash_enabled && <Plus size={12} className="text-white rotate-45" />}
                                    </div>
                                    <input type="checkbox" className="hidden" checked={localConfig.cash_enabled} onChange={e => setLocalConfig({ ...localConfig, cash_enabled: e.target.checked })} />
                                    <span className="text-gray-300 group-hover:text-white transition-colors">Cash</span>
                                </label>
                                <label className="flex items-center space-x-3 cursor-pointer group">
                                    <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${localConfig.digital_enabled ? 'bg-purple-600 border-purple-600' : 'border-gray-500 bg-transparent'}`}>
                                        {localConfig.digital_enabled && <Plus size={12} className="text-white rotate-45" />}
                                    </div>
                                    <input type="checkbox" className="hidden" checked={localConfig.digital_enabled} onChange={e => setLocalConfig({ ...localConfig, digital_enabled: e.target.checked })} />
                                    <span className="text-gray-300 group-hover:text-white transition-colors">Digital / Card</span>
                                </label>
                                <label className="flex items-center space-x-3 cursor-pointer group">
                                    <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${localConfig.upi_enabled ? 'bg-purple-600 border-purple-600' : 'border-gray-500 bg-transparent'}`}>
                                        {localConfig.upi_enabled && <Plus size={12} className="text-white rotate-45" />}
                                    </div>
                                    <input type="checkbox" className="hidden" checked={localConfig.upi_enabled} onChange={e => setLocalConfig({ ...localConfig, upi_enabled: e.target.checked })} />
                                    <span className="text-gray-300 group-hover:text-white transition-colors">Scan & Pay (UPI)</span>
                                </label>
                                {localConfig.upi_enabled && (
                                    <input
                                        type="text"
                                        value={localConfig.upi_id || ''}
                                        onChange={e => setLocalConfig({ ...localConfig, upi_id: e.target.value })}
                                        className="w-full bg-black/20 border border-white/10 rounded px-3 py-1.5 text-sm text-gray-300 focus:border-purple-500 outline-none"
                                        placeholder="UPI ID (e.g. cafe@bank)"
                                    />
                                )}
                            </div>
                        </div>

                        <div className="p-5 rounded-xl bg-white/5 border border-white/10 hover:border-purple-500/30 transition-colors">
                            <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider mb-4 border-b border-white/5 pb-2">Integrations</h3>
                            <div className="space-y-4">
                                <label className="flex items-center space-x-3 cursor-not-allowed opacity-75">
                                    <div className="w-5 h-5 rounded bg-purple-600/50 border border-purple-500 flex items-center justify-center">
                                        <Plus size={12} className="text-white rotate-45" />
                                    </div>
                                    <span className="text-gray-300">Mobile Ordering</span>
                                </label>
                                <button
                                    onClick={() => { onClose(); window.open('/settings/mobile', '_blank'); }}
                                    className="w-full text-left text-xs text-purple-300 hover:text-white border border-purple-500/30 bg-purple-500/10 p-3 rounded transition-colors"
                                >
                                    Manage QR Codes & Menu &rarr;
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="px-8 py-6 flex justify-end items-center border-t border-white/10 bg-black/20 gap-3">
                    <button onClick={onClose} className="px-6 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors font-medium">Cancel</button>
                    <button
                        onClick={() => onSave(localConfig)}
                        className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-8 py-2 rounded-lg font-bold shadow-lg shadow-purple-900/20 active:scale-95 transition-all"
                    >
                        Save Configuration
                    </button>
                </div>
            </div>
        </div>

    );
};

const Dashboard = () => {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const [posConfigs, setPosConfigs] = useState([]);
    const [currentConfig, setCurrentConfig] = useState(null);
    const [showSettings, setShowSettings] = useState(false);
    const [allSessions, setAllSessions] = useState([]);

    useEffect(() => {
        fetchSessionStats();
        fetchPOSConfigs();
        const interval = setInterval(() => { fetchSessionStats(); fetchPOSConfigs(); }, 5000);
        return () => clearInterval(interval);
    }, []);

    const fetchPOSConfigs = async () => { try { const res = await client.get('/pos/configs/'); setPosConfigs(res.data || []); } catch (e) { console.error(e); } };

    useEffect(() => {
        let ws;
        const connect = () => {
            ws = new WebSocket(`ws://${window.location.hostname}:8000/ws/kitchen`);
            ws.onmessage = (event) => {
                try {
                    const msg = JSON.parse(event.data);
                    if (['new_order', 'order_confirmed', 'update_order', 'session_updated', 'payment_success'].includes(msg.event)) {
                        fetchSessionStats();
                        fetchPOSConfigs();
                    }
                } catch (e) { console.error(e); }
            };
            ws.onclose = () => setTimeout(connect, 3000);
        };
        connect();
        return () => ws && ws.close();
    }, []);

    const fetchSessionStats = async () => { try { const res = await client.get('/pos/sessions?limit=50'); setAllSessions(res.data); } catch (e) { console.error(e); } };

    const getConfigStats = (configId) => {
        const configSessions = allSessions.filter(s => s.config_id === configId);
        if (configSessions.length === 0) return { isActive: false, lastDate: 'New', lastSale: '0' };
        const active = configSessions.find(s => s.state === 'opened');
        const lastClosed = configSessions.find(s => s.state === 'closed');
        const displaySession = active || lastClosed || configSessions[0];
        return {
            isActive: !!active,
            lastDate: new Date(displaySession.end_time || displaySession.start_time).toLocaleDateString(),
            lastSale: displaySession.total_sales ? displaySession.total_sales.toFixed(0) : '0'
        };
    };

    const handleCloseSession = async (configId) => {
        const configSessions = allSessions.filter(s => s.config_id === configId);
        const active = configSessions.find(s => s.state === 'opened');
        if (!active) { alert("No active session."); return; }
        if (!confirm("Close Session?")) return;
        try {
            const res = await client.put(`/pos/sessions/${active.id}/close`);
            alert(`Session Closed. Revenue: ₹${res.data.total_sales}`);
            fetchSessionStats();
        } catch (e) { alert("Error closing session"); }
    };

    const openSettings = (config = null) => {
        setCurrentConfig(config || { name: '', cash_enabled: true, digital_enabled: true, upi_enabled: false, upi_id: '' });
        setShowSettings(true);
    };

    const handleSaveConfig = async (configData) => {
        try {
            if (configData.id) await client.put(`/pos/configs/${configData.id}/`, configData);
            else await client.post('/pos/configs/', configData);
            fetchPOSConfigs();
            setShowSettings(false);
        } catch (e) { alert('Failed to save'); }
    };

    const handleDeleteConfig = async (id) => {
        if (!confirm("Delete Terminal?")) return;
        try { await client.delete(`/pos/configs/${id}/`); fetchPOSConfigs(); } catch (e) { alert("Delete failed"); }
    };

    const handleNewFromPopup = () => {
        setCurrentConfig({ name: 'New POS', cash_enabled: true, digital_enabled: true, upi_enabled: false, upi_id: '' });
    };

    return (
        <div className="p-10 w-full animate-fade-in max-w-7xl mx-auto">
            <div className="flex justify-between items-end mb-12">
                <div>
                    <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-purple-200 mb-2">Dashboard</h1>
                    <p className="text-gray-400 font-medium tracking-wide">Welcome, <span className="text-white">Admin</span></p>
                </div>

                <button
                    onClick={() => { logout(); navigate('/login'); }}
                    className="glass-button-secondary bg-red-500/10 hover:bg-red-500/20 text-red-200 border-red-500/20 hover:border-red-500/40"
                >
                    <LogOut size={18} className="mr-2" /> Logout
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8 justify-items-center">
                {posConfigs.map(config => (
                    <POSCard
                        key={config.id}
                        sessionInfo={{ ...getConfigStats(config.id), title: config.name }}
                        onOpenSession={() => navigate('/pos', { state: { configId: config.id } })}
                        onCloseSession={() => handleCloseSession(config.id)}
                        onSettings={() => openSettings(config)}
                        onDelete={() => handleDeleteConfig(config.id)}
                    />
                ))}

                <button
                    onClick={() => openSettings(null)}
                    className="w-full max-w-2xl h-full min-h-[220px] rounded-2xl border-2 border-dashed border-white/10 hover:border-purple-500/50 hover:bg-white/5 transition-all group flex flex-col items-center justify-center gap-4"
                >
                    <div className="w-16 h-16 rounded-full bg-white/5 group-hover:bg-purple-600 group-hover:shadow-lg group-hover:shadow-purple-600/50 flex items-center justify-center transition-all">
                        <Plus size={32} className="text-gray-400 group-hover:text-white" />
                    </div>
                    <span className="text-gray-400 font-bold tracking-wide group-hover:text-white transition-colors">ADD TERMINAL</span>
                </button>
            </div>

            <SettingsPopup
                isOpen={showSettings}
                onClose={() => setShowSettings(false)}
                config={currentConfig}
                onSave={handleSaveConfig}
                onNew={handleNewFromPopup}
            />
        </div>
    );
};

export default Dashboard;
