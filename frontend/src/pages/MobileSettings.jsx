import React, { useState, useEffect } from 'react';
import client from '../api/client';
import { Smartphone, Check, Upload, Trash2, QrCode as QrIcon, Globe, Download, FileText } from 'lucide-react';
import QRCode from "react-qr-code";
import jsPDF from 'jspdf';

const MobileSettings = () => {
    const [config, setConfig] = useState({
        self_ordering_enabled: false,
        mode: 'menu',
        bg_color: '#121212',
        bg_images: [],
        pay_at_counter: true
    });
    const [tables, setTables] = useState([]);
    const [loading, setLoading] = useState(true);
    const [baseUrl, setBaseUrl] = useState(window.location.origin);

    useEffect(() => {
        fetchConfig();
        fetchTables();
        const savedUrl = localStorage.getItem('pos_base_url');
        if (savedUrl) setBaseUrl(savedUrl);
    }, []);

    const fetchConfig = async () => {
        try {
            const res = await client.get('/mobile/config');
            setConfig(res.data);
            setLoading(false);
        } catch (e) {
            console.error(e);
            setLoading(false);
        }
    };

    const fetchTables = async () => {
        try {
            const res = await client.get('/mobile/tables');
            setTables(res.data);
        } catch (e) { console.error(e); }
    };

    const handleSave = async (newConfig) => {
        const configToSave = newConfig || config;
        try {
            await client.put('/mobile/config', configToSave);
            setConfig(configToSave);
            // alert("Settings Saved!"); // Removed alert for smoother toggle UX
        } catch (e) {
            alert("Failed to save settings");
        }
    };

    const handleUrlChange = (e) => {
        setBaseUrl(e.target.value);
        localStorage.setItem('pos_base_url', e.target.value);
    };

    const handleDownload = (id, filename) => {
        const svg = document.getElementById(id);
        if (!svg) return;
        const svgData = new XMLSerializer().serializeToString(svg);
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const img = new Image();
        img.onload = () => {
            canvas.width = svg.clientWidth + 40; // Add padding
            canvas.height = svg.clientHeight + 40;
            ctx.fillStyle = "white";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 20, 20); // Center with padding
            const pngFile = canvas.toDataURL("image/png");
            const downloadLink = document.createElement("a");
            downloadLink.download = `${filename}.png`;
            downloadLink.href = `${pngFile}`;
            downloadLink.click();
        };
        img.src = "data:image/svg+xml;base64," + btoa(svgData);
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await client.post('/mobile/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            const newImages = [...(config.bg_images || []), res.data.url];
            const newConfig = { ...config, bg_images: newImages };
            setConfig(newConfig);
            handleSave(newConfig);
        } catch (e) {
            alert("Upload failed");
            console.error(e);
        }
    };

    const removeImage = (index) => {
        const newImages = config.bg_images.filter((_, i) => i !== index);
        const newConfig = { ...config, bg_images: newImages };
        setConfig(newConfig);
        handleSave(newConfig);
    };

    const generatePDF = async () => {
        const doc = new jsPDF();
        let x = 20;
        let y = 30;

        doc.setFontSize(24);
        doc.text("Mobile Ordering QR Codes", 105, 20, { align: "center" });
        doc.setFontSize(12);
        doc.text(`Base URL: ${baseUrl}`, 105, 28, { align: "center" });

        const svgToPng = (svgId) => {
            return new Promise((resolve) => {
                const svg = document.getElementById(svgId);
                if (!svg) { resolve(null); return; }
                const serializer = new XMLSerializer();
                const source = serializer.serializeToString(svg);
                const canvas = document.createElement("canvas");
                canvas.width = 500;
                canvas.height = 500;
                const ctx = canvas.getContext("2d");
                const img = new Image();
                img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
                img.onload = () => {
                    ctx.fillStyle = "white";
                    ctx.fillRect(0, 0, 500, 500);
                    ctx.drawImage(img, 0, 0, 500, 500);
                    resolve(canvas.toDataURL("image/png"));
                };
            });
        };

        // Generic
        const genericData = await svgToPng('qr-generic');
        if (genericData) {
            doc.addImage(genericData, 'PNG', x, y, 50, 50);
            doc.setFontSize(12);
            doc.text("Generic / Counter", x + 25, y + 55, { align: "center" });
            x += 60;
        }

        // Tables
        for (let i = 0; i < tables.length; i++) {
            const table = tables[i];
            const data = await svgToPng(`qr-${table.id}`);
            if (data) {
                if (x + 50 > 200) { x = 20; y += 70; }
                if (y + 50 > 280) { doc.addPage(); y = 30; x = 20; }

                doc.addImage(data, 'PNG', x, y, 50, 50);
                doc.text(`Table ${table.table_number}`, x + 25, y + 55, { align: "center" });
                x += 60;
            }
        }

        doc.save("QR_Codes_Export.pdf");
    };

    if (loading) return <div className="p-8 text-white">Loading...</div>;

    return (
        <div className="p-8 max-w-6xl mx-auto animate-fade-in text-gray-200">
            <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-2">
                <Smartphone className="text-purple-500" /> Mobile Order Settings
            </h1>
            <p className="text-gray-400 mb-8">Configure your digital menu and QR ordering experience.</p>

            {/* Main Settings Card */}
            <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl p-8 mb-8 shadow-xl">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 border-b border-gray-700 pb-4 gap-4">
                    <h2 className="text-xl font-bold text-white">General Configuration</h2>

                    <div className="flex items-center gap-6">
                        {/* Base URL Input */}
                        <div className="flex items-center gap-2 bg-[#2a2a2a] px-3 py-1.5 rounded-lg border border-gray-600 focus-within:border-purple-500">
                            <Globe size={16} className="text-gray-400" />
                            <input
                                value={baseUrl}
                                onChange={handleUrlChange}
                                className="bg-transparent text-sm text-white outline-none w-48 placeholder-gray-600"
                                placeholder="e.g. 192.168.1.5:5173"
                            />
                            <div className="text-xs text-gray-500 hidden md:block" title="Set to your local IP for mobile access">(Server IP)</div>
                        </div>

                        <label className="flex items-center gap-3 cursor-pointer">
                            <span className="text-gray-300 font-medium">Enable Self Ordering</span>
                            <div className="relative">
                                <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={config.self_ordering_enabled}
                                    onChange={e => handleSave({ ...config, self_ordering_enabled: e.target.checked })}
                                />
                                <div className="w-14 h-7 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-purple-600"></div>
                            </div>
                        </label>
                    </div>
                </div>

                <div className={`grid grid-cols-1 md:grid-cols-2 gap-12 transition-opacity ${config.self_ordering_enabled ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>

                    {/* Left Column: Functionality */}
                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-bold text-gray-400 mb-2">Ordering Mode</label>
                            <select
                                value={config.mode}
                                onChange={e => handleSave({ ...config, mode: e.target.value })}
                                className="w-full bg-[#2a2a2a] border border-gray-600 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none"
                            >
                                <option value="online">Online Ordering (Cart & Checkout)</option>
                                <option value="menu">QR Menu (View Only)</option>
                            </select>
                            <p className="text-xs text-gray-500 mt-2">
                                {config.mode === 'online' ? "Customers can add items to cart and place orders directly to kitchen." : "Customers can only browse the digital menu."}
                            </p>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-400 mb-2">Payment Method</label>
                            <div className="bg-[#2a2a2a] border border-gray-600 rounded-lg px-4 py-3 text-gray-400 flex items-center gap-2">
                                <input type="checkbox" checked={true} readOnly className="checked:accent-purple-600" />
                                Pay at Counter (Default)
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-400 mb-2">Preview</label>
                            <a href={`${baseUrl}/mobile?token=generic`} target="_blank" className="text-purple-400 hover:text-purple-300 underline text-sm">Open Webpage Preview &rarr;</a>
                        </div>
                    </div>

                    {/* Right Column: Aesthetics */}
                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-bold text-gray-400 mb-2">Background Color</label>
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-full border border-gray-600 shadow-inner" style={{ backgroundColor: config.bg_color }}></div>
                                <input
                                    type="color"
                                    value={config.bg_color}
                                    onChange={e => setConfig({ ...config, bg_color: e.target.value })}
                                    onBlur={() => handleSave()}
                                    className="bg-transparent h-10 w-24 cursor-pointer"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-400 mb-2">Background Images</label>
                            <div className="flex flex-wrap gap-4 mb-3">
                                {config.bg_images && config.bg_images.map((img, idx) => (
                                    <div key={idx} className="relative group w-20 h-20 rounded-lg overflow-hidden border border-gray-600">
                                        <img src={`http://localhost:8000${img}`} alt="bg" className="w-full h-full object-cover" />
                                        <button onClick={() => removeImage(idx)} className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-red-500 transition-opacity">
                                            <Trash2 size={20} />
                                        </button>
                                    </div>
                                ))}
                                <label className="w-20 h-20 rounded-lg border-2 border-dashed border-gray-600 hover:border-purple-500 hover:bg-[#2a2a2a] flex flex-col items-center justify-center cursor-pointer transition-colors">
                                    <Upload size={20} className="text-gray-400" />
                                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                                </label>
                            </div>
                            <p className="text-xs text-gray-500">Upload multiple images for a slideshow effect.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* QR Codes Section */}
            {config.self_ordering_enabled && (
                <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl p-8 shadow-xl">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            <QrIcon className="text-purple-500" /> Table QR Codes
                        </h2>
                        <button
                            onClick={generatePDF}
                            className="bg-white text-black px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-gray-200 transition-colors"
                        >
                            <FileText size={16} /> Download PDF
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {/* Generic QR */}
                        <div className="bg-[#2a2a2a] p-6 rounded-xl border border-gray-600 flex flex-col items-center text-center">
                            <h3 className="text-lg font-bold text-white mb-1">Generic / Takeaway</h3>
                            <p className="text-xs text-gray-400 mb-4">For counter orders or external links</p>
                            <div className="bg-white p-2 rounded-lg mb-4">
                                <QRCode id="qr-generic" value={`${baseUrl}/mobile?token=generic`} size={120} />
                            </div>
                            <button onClick={() => handleDownload('qr-generic', 'POS-Generic-QR')} className="text-sm bg-gray-700 hover:bg-gray-600 text-white px-3 py-1.5 rounded transition-colors flex items-center gap-1">
                                <Download size={14} /> Download
                            </button>
                        </div>

                        {/* Table QRs */}
                        {tables.map(table => (
                            <div key={table.id} className="bg-[#2a2a2a] p-6 rounded-xl border border-gray-600 flex flex-col items-center text-center relative overflow-hidden">
                                <h3 className="text-lg font-bold text-white mb-1">Table {table.table_number || table.number}</h3>
                                <p className="text-xs text-gray-400 mb-4">Token: {table.token?.substring(0, 6)}...</p>
                                <div className="bg-white p-2 rounded-lg mb-4">
                                    <QRCode id={`qr-${table.id}`} value={`${baseUrl}/mobile?token=${table.token}`} size={120} />
                                </div>
                                <button onClick={() => handleDownload(`qr-${table.id}`, `POS-Table-${table.table_number}`)} className="text-sm bg-purple-600 hover:bg-purple-500 text-white px-3 py-1.5 rounded transition-colors shadow-lg flex items-center gap-1">
                                    <Download size={14} /> Download QR
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default MobileSettings;
