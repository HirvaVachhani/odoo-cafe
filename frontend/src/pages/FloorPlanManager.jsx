import React, { useState, useEffect } from 'react';
import {
    ArrowRight, ChevronDown, Check, X, Copy, Trash2, Plus, Settings, GripVertical, ToggleLeft, ToggleRight
} from 'lucide-react';
import client from '../api/client';

const FloorPlanManager = () => {
    const [floorPlanEnabled, setFloorPlanEnabled] = useState(true);
    const [showFloorEditor, setShowFloorEditor] = useState(false);

    // Data Lists
    const [floors, setFloors] = useState([]);
    const [selectedFloorId, setSelectedFloorId] = useState(null);
    const [currentFloor, setCurrentFloor] = useState(null);
    const [tables, setTables] = useState([]);
    const [posConfigs, setPosConfigs] = useState([]);

    // UI State
    const [loading, setLoading] = useState(false);
    const [selectedTableIds, setSelectedTableIds] = useState([]);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    // Connection State
    const [isConnected, setIsConnected] = useState(false);

    // Ref to track selected floor for WS callback (avoid stale closures)
    const selectedFloorRef = React.useRef(selectedFloorId);

    useEffect(() => {
        selectedFloorRef.current = selectedFloorId;
    }, [selectedFloorId]);

    const broadcastChange = async () => {
        try {
            await client.post('/ws/broadcast', { event: 'tables_updated', data: {} });
        } catch (e) { }
    };

    useEffect(() => {
        fetchInitialData();

        let ws;
        const connectWs = () => {
            ws = new WebSocket('ws://localhost:8000/ws/kitchen');

            ws.onopen = () => {
                console.log("Connected to Floor Sync");
                setIsConnected(true);
            };

            ws.onclose = () => {
                console.log("Disconnected from Floor Sync");
                setIsConnected(false);
                setTimeout(connectWs, 3000); // Auto reconnect
            };

            ws.onmessage = (event) => {
                try {
                    const msg = JSON.parse(event.data);
                    if (msg.event === 'tables_updated') {
                        console.log("Floor Plan Updated - Refreshing");
                        fetchInitialData();
                        if (selectedFloorRef.current) {
                            fetchTables(selectedFloorRef.current);
                        }
                    }
                } catch (e) { }
            };
        };

        connectWs();
        return () => ws && ws.close();
    }, []);

    const fetchInitialData = async () => {
        try {
            const [fRes, pRes] = await Promise.all([
                client.get('/floors/'),
                client.get('/pos/configs/')
            ]);
            setFloors(fRes.data);
            setPosConfigs(pRes.data);

            if (fRes.data.length > 0) {
                // Auto select first
                // setSelectedFloorId(fRes.data[0].id); // Don't auto-open editor, just prep
            }
        } catch (e) { console.error(e); }
    };

    const handleOpenPlan = async () => {
        if (floors.length === 0) {
            // Create default ground floor if none
            await createDefaultFloor();
        } else {
            setSelectedFloorId(floors[0].id);
            fetchTables(floors[0].id);
        }
        setShowFloorEditor(true);
    };

    const createDefaultFloor = async () => {
        setLoading(true);
        try {
            const res = await client.post('/floors/', { name: 'Ground Floor' });
            setFloors([res.data]);
            setSelectedFloorId(res.data.id);
            fetchTables(res.data.id);
        } catch (e) { console.error(e); }
        setLoading(false);
    };

    const fetchTables = async (floorId) => {
        try {
            // Re-fetch floor to get tables? The endpoint logic returns basic floor.
            // My backend returns list of floors. 
            // I need to find the floor in list or refetch specific. 
            // Actually schemas.Floor includes tables: List[Table] = []
            // So listing floors includes tables.
            // Let's re-fetch floors.
            const res = await client.get('/floors/');
            setFloors(res.data);
            const floor = res.data.find(f => f.id === floorId);
            if (floor) {
                setCurrentFloor(floor);
                setTables(floor.tables || []);
            }
        } catch (e) { console.error(e); }
    };

    const updateFloor = async (updates) => {
        if (!currentFloor) return;
        try {
            await client.put(`/floors/${currentFloor.id}`, updates);
            // Refresh
            // Refresh
            fetchTables(currentFloor.id);
            broadcastChange();
        } catch (e) {
            console.error(e);
            alert("Failed to update floor");
        }
    };

    // Table Actions
    const handleAddTable = async () => {
        if (!currentFloor) return;
        try {
            // Auto num: max + 1
            const max = tables.reduce((acc, t) => Math.max(acc, parseInt(t.table_number) || 0), 0);
            await client.post(`/floors/${currentFloor.id}/tables`, {
                table_number: String(max + 1 || 1),
                seats: 2,
                floor_id: currentFloor.id
            });
            fetchTables(currentFloor.id);
            broadcastChange();
        } catch (e) {
            console.error(e);
        }
    };

    const handleUpdateTable = async (id, payload) => {
        try {
            await client.put(`/floors/tables/${id}`, payload);
            setTables(prev => prev.map(t => t.id === id ? { ...t, ...payload } : t));
            broadcastChange();
        } catch (e) { console.error(e); }
    };

    const handleSelectTable = (id) => {
        setSelectedTableIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    const handleBulkDelete = async () => {
        if (!confirm(`Delete ${selectedTableIds.length} tables?`)) return;
        try {
            // Sequential delete as I implemented delete single
            // Ideally backend bulk delete
            for (const id of selectedTableIds) {
                await client.delete(`/floors/tables/${id}`);
            }
            setSelectedTableIds([]);
            fetchTables(currentFloor.id);
            broadcastChange();
        } catch (e) { console.error(e); }
    };

    const handleBulkDuplicate = async () => {
        try {
            await client.post(`/floors/tables/duplicate`, selectedTableIds); // Send list direct body? or object? 
            // My backend expects List[int] as body.
            setSelectedTableIds([]);
            fetchTables(currentFloor.id);
            broadcastChange();
        } catch (e) { console.error(e); }
    };

    const createNewFloor = async () => {
        setLoading(true);
        try {
            const name = `Floor ${floors.length + 1}`;
            const res = await client.post('/floors/', { name });
            setFloors([...floors, res.data]);
            setSelectedFloorId(res.data.id);
            fetchTables(res.data.id);
        } catch (e) { console.error(e); }
        setLoading(false);
    };

    const deleteFloor = async (id) => {
        if (!confirm("Delete this floor and all its tables?")) return;
        setLoading(true);
        try {
            await client.delete(`/floors/${id}`);
            const newFloors = floors.filter(f => f.id !== id);
            setFloors(newFloors);

            if (newFloors.length > 0) {
                setSelectedFloorId(newFloors[0].id);
                fetchTables(newFloors[0].id);
                broadcastChange();
            } else {
                setSelectedFloorId(null);
                setCurrentFloor(null);
                setTables([]);
            }
        } catch (e) {
            console.error(e);
            alert("Failed to delete floor");
        }
        setLoading(false);
    };

    return (
        <div className="flex flex-col h-full bg-[#121212] p-8 text-gray-200 animate-fade-in overflow-y-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-white">Point of Sale – Odoo Cafe</h1>
                <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold px-2 py-1 rounded border ${isConnected ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-red-500/20 text-red-400 border-red-500/30'}`}>
                        {isConnected ? '● Sync Active' : '○ Disconnected'}
                    </span>
                    <button onClick={() => fetchInitialData()} className="p-2 hover:bg-gray-800 rounded text-gray-400 transition-colors" title="Force Refresh">
                        <ArrowRight size={16} className="transform rotate-180" />
                    </button>
                </div>
            </div>

            {/* SETTINGS CARD */}
            <div className="bg-[#1e1e1e] border border-gray-700 rounded-lg p-6 max-w-4xl shadow-lg mb-8">
                <div className="border-b border-gray-700 pb-4 mb-4">
                    <h2 className="text-xl font-semibold text-gray-100">POS Interface</h2>
                </div>

                <div className="flex items-center gap-4 mb-4">
                    <div
                        className={`w-5 h-5 border rounded flex items-center justify-center cursor-pointer transition-colors ${floorPlanEnabled ? 'bg-purple-600 border-purple-600' : 'border-gray-500'}`}
                        onClick={() => setFloorPlanEnabled(!floorPlanEnabled)}
                    >
                        {floorPlanEnabled && <Check size={14} className="text-white" />}
                    </div>
                    <span className="text-gray-300 font-medium">Floor Plan</span>
                </div>

                {floorPlanEnabled && (
                    <div className="pl-9">
                        <button
                            onClick={handleOpenPlan}
                            className="flex items-center gap-2 bg-[#2a2a2a] hover:bg-purple-600/20 text-purple-400 hover:text-purple-300 border border-gray-600 hover:border-purple-500 px-4 py-2 rounded transition-all"
                        >
                            Plan <ArrowRight size={16} />
                        </button>
                    </div>
                )}
            </div>

            {/* FLOOR EDITOR (Slide in or appear) */}
            {showFloorEditor && (
                <div className="bg-[#1e1e1e] border border-gray-700 rounded-lg p-0 max-w-5xl shadow-2xl animate-slide-in-up">

                    {/* Floor Tabs */}
                    <div className="flex items-center gap-2 p-4 px-6 border-b border-gray-700 bg-[#252525] round-t-lg overflow-x-auto">
                        {floors.map(f => (
                            <button
                                key={f.id}
                                onClick={() => { setSelectedFloorId(f.id); fetchTables(f.id); }}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${currentFloor?.id === f.id ? 'bg-purple-600 border-purple-500 text-white' : 'bg-[#2a2a2a] border-gray-700 text-gray-400 hover:text-white hover:border-gray-600'}`}
                            >
                                {f.name}
                            </button>
                        ))}
                        <button
                            onClick={createNewFloor}
                            className="p-2 rounded-lg bg-[#2a2a2a] border border-gray-700 text-gray-400 hover:text-green-400 hover:border-green-500/50 transition-colors"
                            title="Add New Floor"
                        >
                            <Plus size={18} />
                        </button>
                    </div>

                    {currentFloor && (
                        <>
                            {/* Header */}
                            <div className="p-6 border-b border-gray-700 relative">
                                <div className="absolute top-6 right-6 flex items-center gap-3">
                                    <button
                                        onClick={handleAddTable}
                                        className="flex items-center gap-2 bg-purple-600/20 hover:bg-purple-600/40 text-purple-400 hover:text-white border border-purple-500/30 px-4 py-2 rounded-lg transition-colors text-sm font-medium"
                                    >
                                        <Plus size={16} /> Add Table
                                    </button>
                                    <button
                                        onClick={() => deleteFloor(currentFloor.id)}
                                        className="flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 border border-red-500/30 px-4 py-2 rounded-lg transition-colors text-sm font-medium"
                                    >
                                        <Trash2 size={16} /> Delete Floor
                                    </button>
                                </div>
                                <div className="mb-6">
                                    <label className="text-gray-500 text-xs uppercase tracking-wider font-bold mb-1 block">Floor Name</label>
                                    <input
                                        className="bg-transparent text-2xl font-bold text-white placeholder-gray-600 outline-none w-full border-b border-gray-700 focus:border-purple-500 transition-colors pb-2"
                                        value={currentFloor.name}
                                        onChange={(e) => updateFloor({ name: e.target.value })}
                                    />
                                </div>

                                <div className="flex items-center gap-4">
                                    <label className="text-gray-400 text-sm font-medium">Point Of Sale</label>
                                    {/* M2M Mock - Simplified to single select or pills for now as basic dropdown requested */}
                                    <div className="relative">
                                        <button
                                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                            className="bg-[#252525] border border-gray-600 px-3 py-1.5 rounded flex items-center gap-2 text-sm text-white min-w-[200px] justify-between cursor-pointer"
                                        >
                                            <span className="truncate max-w-[170px]">
                                                {(currentFloor.pos_configs && currentFloor.pos_configs.length > 0)
                                                    ? currentFloor.pos_configs.map(p => p.name).join(', ')
                                                    : "Select POS..."}
                                            </span>
                                            <ChevronDown size={14} />
                                        </button>

                                        {isDropdownOpen && (
                                            <div className="absolute top-full left-0 w-full bg-[#252525] border border-gray-700 rounded mt-1 z-50 shadow-xl max-h-60 overflow-y-auto">
                                                {posConfigs.map(p => {
                                                    const currentIds = currentFloor.pos_configs?.map(pc => pc.id) || [];
                                                    const isSelected = currentIds.includes(p.id);
                                                    return (
                                                        <div
                                                            key={p.id}
                                                            className={`px-3 py-2 hover:bg-purple-600/20 cursor-pointer text-sm flex items-center justify-between ${isSelected ? 'bg-purple-600/10 text-purple-400' : 'text-gray-300'}`}
                                                            onClick={() => {
                                                                updateFloor({ pos_config_ids: [p.id] });
                                                                setIsDropdownOpen(false);
                                                            }}
                                                        >
                                                            <span>{p.name}</span>
                                                            {isSelected && <Check size={14} />}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* BULK ACTION BAR */}
                            {selectedTableIds.length > 0 && (
                                <div className="bg-[#2a2a2a] p-2 px-6 flex items-center gap-4 animate-fade-in border-b border-gray-700">
                                    <span className="bg-blue-600/20 text-blue-300 px-2 py-1 rounded text-xs font-bold border border-blue-500/30">
                                        {selectedTableIds.length} Selected
                                    </span>
                                    <div className="h-6 w-px bg-gray-600"></div>
                                    <div className="flex gap-2">
                                        <button onClick={handleBulkDuplicate} className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-white/10 rounded text-sm text-gray-300 hover:text-white transition-colors">
                                            <Copy size={14} /> Duplicate
                                        </button>
                                        <button onClick={handleBulkDelete} className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-red-900/30 rounded text-sm text-red-400 hover:text-red-300 transition-colors">
                                            <Trash2 size={14} /> Delete
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* TABLE LIST */}
                            <div className="bg-[#1e1e1e] min-h-[400px]">
                                <div className="grid grid-cols-12 bg-[#252525] p-3 px-6 text-sm font-bold text-gray-400 border-b border-gray-700">
                                    <div className="col-span-1">
                                        <input
                                            type="checkbox"
                                            className="rounded bg-gray-700 border-gray-600"
                                            checked={tables.length > 0 && selectedTableIds.length === tables.length}
                                            onChange={(e) => setSelectedTableIds(e.target.checked ? tables.map(t => t.id) : [])}
                                        />
                                    </div>
                                    <div className="col-span-2">Table Number</div>
                                    <div className="col-span-2">Seats</div>
                                    <div className="col-span-2 text-center">Active</div>
                                    <div className="col-span-2 text-center">Status</div>
                                    <div className="col-span-2">Appointment Resource</div>
                                    <div className="col-span-1 text-center">Actions</div>
                                </div>

                                <div className="divide-y divide-gray-800">
                                    {tables.map(t => (
                                        <div key={t.id} className={`grid grid-cols-12 p-3 px-6 items-center text-sm hover:bg-[#2a2a2a] transition-colors ${selectedTableIds.includes(t.id) ? 'bg-[#2a2a2a]' : ''}`}>
                                            <div className="col-span-1">
                                                <input
                                                    type="checkbox"
                                                    className="rounded bg-gray-700 border-gray-600"
                                                    checked={selectedTableIds.includes(t.id)}
                                                    onChange={() => handleSelectTable(t.id)}
                                                />
                                            </div>
                                            <div className="col-span-2">
                                                <input
                                                    className="bg-transparent text-white font-medium outline-none w-full border-b border-transparent focus:border-purple-500 focus:bg-[#1a1a1a]"
                                                    value={t.table_number}
                                                    onChange={(e) => handleUpdateTable(t.id, { table_number: e.target.value })}
                                                />
                                            </div>
                                            <div className="col-span-2">
                                                <input
                                                    type="number"
                                                    className="bg-transparent text-gray-300 outline-none w-16 border-b border-transparent focus:border-purple-500 focus:bg-[#1a1a1a]"
                                                    value={t.seats}
                                                    onChange={(e) => handleUpdateTable(t.id, { seats: parseInt(e.target.value) })}
                                                />
                                            </div>
                                            <div className="col-span-2 flex justify-center">
                                                <div
                                                    className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors ${t.active ? 'bg-green-600' : 'bg-gray-600'}`}
                                                    onClick={() => handleUpdateTable(t.id, { active: !t.active })}
                                                >
                                                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${t.active ? 'left-6' : 'left-1'}`} />
                                                </div>
                                            </div>
                                            <div className="col-span-2 flex justify-center">
                                                {t.active ? (
                                                    <button
                                                        onClick={() => handleUpdateTable(t.id, { is_booked: !t.is_booked })}
                                                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border cursor-pointer hover:opacity-80 transition-opacity ${t.is_booked
                                                            ? 'bg-red-500/20 text-red-400 border-red-500/30'
                                                            : 'bg-green-500/20 text-green-400 border-green-500/30'}`}
                                                        title="Click to toggle booking status"
                                                    >
                                                        {t.is_booked ? 'Booked' : 'Available'}
                                                    </button>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border bg-red-500/20 text-red-400 border-red-500/30 cursor-not-allowed">
                                                        Booked
                                                    </span>
                                                )}
                                            </div>
                                            <div className="col-span-2 text-gray-500 italic truncate">
                                                Table {t.table_number} (Seating {t.seats})
                                            </div>
                                            <div className="col-span-1 flex justify-center">
                                                <button
                                                    onClick={async () => {
                                                        if (confirm('Delete table?')) {
                                                            await client.delete(`/floors/tables/${t.id}`);
                                                            fetchTables(currentFloor.id);
                                                        }
                                                    }}
                                                    className="text-gray-500 hover:text-red-500 p-1 hover:bg-red-500/10 rounded transition-colors"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Add Row */}
                                <div className="p-3 px-6 border-t border-gray-800">
                                    <button onClick={handleAddTable} className="text-gray-500 hover:text-purple-400 text-sm flex items-center gap-2 transition-colors">
                                        <Plus size={16} /> Add a line
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default FloorPlanManager;
