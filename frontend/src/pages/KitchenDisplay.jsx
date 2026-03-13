import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import { ChefHat, Search, X, ChevronLeft, ChevronRight, CheckCircle, Clock, Utensils, Home } from 'lucide-react';

const KitchenDisplay = () => {
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    // UI States
    const [activeTab, setActiveTab] = useState('to_cook'); // to_cook, preparing, ready
    const [searchQuery, setSearchQuery] = useState('');
    const [sidebarFilter, setSidebarFilter] = useState(null); // { type: 'product'|'category', value: '' }
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    // Polling for updates
    useEffect(() => {
        fetchOrders();
        const interval = setInterval(fetchOrders, 5000);
        return () => clearInterval(interval);
    }, []);

    const fetchOrders = async () => {
        try {
            // Fetch all active orders (we filter locally to ensure counts are correct)
            // We might want to fetch 'ready' ones too for the completed tab
            const res = await client.get('/orders/');
            // Filter out Served/Cancelled unless we want history
            // Assuming 'completed' means 'ready' in KDS context, and 'served' is archieved
            setOrders(res.data.filter(o => o.status !== 'draft' && o.status !== 'cancelled'));
            setLoading(false);
        } catch (e) {
            console.error("Failed to fetch KDS orders", e);
        }
    };

    // --- LOGIC ---

    // 1. Group Orders by Status for Tabs
    const ordersByStatus = useMemo(() => {
        return {
            to_cook: orders.filter(o => o.items.some(i => i.state === 'to_cook')),
            preparing: orders.filter(o => o.items.some(i => i.state === 'preparing') && !o.items.some(i => i.state === 'to_cook')),
            ready: orders.filter(o => o.items.every(i => i.state === 'ready' || i.state === 'served') && o.payment_status !== 'pending_kitchen'), // broad check
            // Simplifying: If ANY item is 'to_cook', order is in To Cook.
            // If NO 'to_cook' but ANY 'preparing', order is in Preparing.
            // If ALL 'ready'/'served', order is Ready (Completed tab).
        };
    }, [orders]);

    // 2. Extract Sidebar Counts (from the current Active Tab's orders ONLY? Or global? 
    // Image says "Filter: visible based on ticket available in the kitchen". 
    // Usually implies global active tickets)
    const activeOrders = [...ordersByStatus.to_cook, ...ordersByStatus.preparing];

    const sidebarData = useMemo(() => {
        const products = {};
        const categories = {};

        activeOrders.forEach(order => {
            order.items.forEach(item => {
                // Products
                const pName = item.product?.name || "Unknown";
                if (!products[pName]) products[pName] = 0;
                if (item.state !== 'ready' && item.state !== 'served') products[pName] += item.quantity;

                // Categories
                const cName = item.product?.category || "Other";
                if (!categories[cName]) categories[cName] = 0;
                if (item.state !== 'ready' && item.state !== 'served') categories[cName] += item.quantity;
            });
        });

        return { products, categories };
    }, [orders]);

    // 3. Filter for Main Grid
    const filteredOrders = useMemo(() => {
        let list = ordersByStatus[activeTab] || [];

        // Search
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            list = list.filter(o =>
                o.order_number.toLowerCase().includes(q) ||
                o.table?.table_number?.toString().includes(q)
            );
        }

        // Sidebar Filter
        if (sidebarFilter) {
            list = list.filter(o =>
                o.items.some(i => {
                    const matchProduct = sidebarFilter.type === 'product' && i.product?.name === sidebarFilter.value;
                    const matchCategory = sidebarFilter.type === 'category' && i.product?.category === sidebarFilter.value;
                    return (matchProduct || matchCategory) && i.state !== 'ready'; // Only show if relevant item is active
                })
            );
        }

        return list;
    }, [ordersByStatus, activeTab, searchQuery, sidebarFilter]);

    // 4. Pagination
    const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
    const displayedOrders = filteredOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    // --- ACTIONS ---

    const handleItemClick = async (order, item) => {
        // Toggle state: to_cook -> preparing -> ready
        // Logic: if current tab is 'to_cook', bump to 'preparing'. 
        // If 'preparing', bump to 'ready'.

        let nextState = 'ready';
        if (item.state === 'to_cook') nextState = 'preparing';
        else if (item.state === 'preparing') nextState = 'ready';
        else if (item.state === 'ready') nextState = 'served'; // or undo?

        // Optimistic Update
        const updatedOrders = orders.map(o => {
            if (o.id === order.id) {
                return { ...o, items: o.items.map(i => i.id === item.id ? { ...i, state: nextState } : i) };
            }
            return o;
        });
        setOrders(updatedOrders);

        // API Call
        try {
            await client.put(`/orders/${order.id}/items/${item.id}/status?status=${nextState}`);
        } catch (e) { fetchOrders(); } // Revert on fail
    };

    const handleOrderNextStage = async (order) => {
        // Move all items in current stage to next stage
        // If tab To Cook -> All 'to_cook' items become 'preparing'
        const itemsToUpdate = order.items.filter(i => {
            if (activeTab === 'to_cook') return i.state === 'to_cook';
            if (activeTab === 'preparing') return i.state === 'preparing';
            return false;
        });

        if (itemsToUpdate.length === 0 && activeTab !== 'ready') return; // Nothing to do

        const nextState = activeTab === 'to_cook' ? 'preparing' : 'ready';

        // Optimistic
        const updatedOrders = orders.map(o => {
            if (o.id === order.id) {
                return { ...o, items: o.items.map(i => itemsToUpdate.find(up => up.id === i.id) ? { ...i, state: nextState } : i) };
            }
            return o;
        });
        setOrders(updatedOrders);

        // API Calls (Parallel)
        try {
            await Promise.all(itemsToUpdate.map(i =>
                client.put(`/orders/${order.id}/items/${i.id}/status?status=${nextState}`)
            ));
        } catch (e) { fetchOrders(); }
    };


    return (
        <div className="flex h-screen bg-[#121212] text-white font-sans overflow-hidden">

            {/* --- SIDEBAR --- */}
            <div className="w-72 bg-[#1a1f2e] border-r border-gray-800 flex flex-col shrink-0">
                <div className="p-4 border-b border-gray-800 flex justify-between items-center">
                    <h2 className="font-bold text-gray-400 uppercase tracking-wider text-xs">Filter</h2>
                    {sidebarFilter && (
                        <button onClick={() => setSidebarFilter(null)} className="text-xs text-orange-400 hover:text-orange-300 flex items-center gap-1">
                            <X size={12} /> Clear
                        </button>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-6">
                    {/* Products List */}
                    <div>
                        <div className="px-2 mb-2 text-xs font-bold text-gray-500 uppercase">Product</div>
                        <div className="space-y-1">
                            {Object.entries(sidebarData.products).map(([name, count]) => (
                                <button key={name}
                                    onClick={() => setSidebarFilter({ type: 'product', value: name })}
                                    className={`w-full text-left px-3 py-2 rounded-lg text-sm flex justify-between items-center transition-colors ${sidebarFilter?.type === 'product' && sidebarFilter.value === name ? 'bg-orange-600/20 text-orange-400 border border-orange-600/50' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                                >
                                    <span className="truncate">{name}</span>
                                    <span className="bg-gray-800 text-gray-300 text-[10px] px-1.5 py-0.5 rounded-full">{count}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Categories List */}
                    <div>
                        <div className="px-2 mb-2 text-xs font-bold text-gray-500 uppercase">Category</div>
                        <div className="space-y-1">
                            {Object.entries(sidebarData.categories).map(([name, count]) => (
                                <button key={name}
                                    onClick={() => setSidebarFilter({ type: 'category', value: name })}
                                    className={`w-full text-left px-3 py-2 rounded-lg text-sm flex justify-between items-center transition-colors ${sidebarFilter?.type === 'category' && sidebarFilter.value === name ? 'bg-blue-600/20 text-blue-400 border border-blue-600/50' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                                >
                                    <span className="truncate">{name}</span>
                                    <span className="bg-gray-800 text-gray-300 text-[10px] px-1.5 py-0.5 rounded-full">{count}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="p-4 border-t border-gray-800 text-xs text-gray-500">
                    KDS v2.0 • {activeOrders.length} Active Orders
                </div>
            </div>

            {/* --- MAIN CONTENT --- */}
            <div className="flex-1 flex flex-col overflow-hidden relative">

                {/* Header */}
                <div className="h-16 bg-[#1a1f2e] border-b border-gray-800 flex items-center justify-between px-6 shrink-0">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate('/')} className="p-2 bg-[#252a3a] rounded-lg text-gray-400 hover:text-white hover:bg-[#333] transition-colors border border-gray-700">
                            <Home size={20} />
                        </button>
                        <div className="bg-orange-500 p-2 rounded-lg shadow-[0_0_15px_rgba(249,115,22,0.4)]">
                            <Utensils className="text-white" size={20} />
                        </div>
                        <h1 className="text-xl font-bold tracking-wide">Kitchen Display</h1>
                    </div>

                    {/* Stats / Tabs */}
                    <div className="flex bg-[#121212] p-1 rounded-lg border border-gray-700">
                        {[
                            { id: 'to_cook', label: 'To Cook', count: ordersByStatus.to_cook.length, color: 'text-blue-400' },
                            { id: 'preparing', label: 'Preparing', count: ordersByStatus.preparing.length, color: 'text-orange-400' },
                            { id: 'ready', label: 'Completed', count: ordersByStatus.ready.length, color: 'text-green-400' },
                        ].map(tab => (
                            <button key={tab.id} onClick={() => { setActiveTab(tab.id); setCurrentPage(1); }}
                                className={`px-6 py-2 rounded-md text-sm font-bold flex items-center gap-3 transition-all ${activeTab === tab.id ? 'bg-[#2a2a2a] text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                            >
                                {tab.label}
                                <span className={`text-xs ${tab.color} bg-[#1a1f2e] px-2 py-0.5 rounded-full`}>{tab.count}</span>
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                            <input
                                className="bg-[#121212] border border-gray-700 rounded-lg pl-9 pr-4 py-2 text-sm text-white focus:border-orange-500 outline-none w-64"
                                placeholder="Search order #..."
                                value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-400">
                            <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} className="p-2 hover:bg-white/5 rounded disabled:opacity-30"><ChevronLeft size={20} /></button>
                            <span>{currentPage} / {totalPages || 1}</span>
                            <button disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p + 1)} className="p-2 hover:bg-white/5 rounded disabled:opacity-30"><ChevronRight size={20} /></button>
                        </div>
                    </div>
                </div>

                {/* Grid */}
                <div className="flex-1 overflow-y-auto p-6 bg-[#121212]">
                    {displayedOrders.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-600">
                            <ChefHat size={64} className="mb-4 opacity-20" />
                            <p className="text-xl">No orders in {activeTab.replace('_', ' ')}</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {displayedOrders.map(order => {
                                const startTime = new Date(order.created_at);
                                const waitTime = Math.floor((Date.now() - startTime) / 60000);

                                return (
                                    <div key={order.id} className="bg-[#1a1f2e] border border-gray-800 rounded-xl overflow-hidden shadow-xl hover:border-gray-600 transition-colors flex flex-col group animate-fade-in relative">
                                        {/* Card Header */}
                                        <div className={`p-4 flex justify-between items-center ${activeTab === 'ready' ? 'bg-green-600' : 'bg-orange-600'}`}>
                                            <div className="font-bold text-white text-lg">{order.order_number}</div>
                                            <div className="bg-black/30 px-3 py-1 rounded text-xs font-bold text-white">Table {order.table?.table_number || 'NA'}</div>
                                        </div>

                                        {/* Time Bar */}
                                        <div className="bg-[#151824] px-4 py-2 flex justify-between items-center text-xs text-gray-400 border-b border-gray-800">
                                            <span>Order #{order.id}</span>
                                            <div className={`flex items-center gap-1 ${waitTime > 20 ? 'text-red-400' : 'text-gray-400'}`}>
                                                <Clock size={12} /> {waitTime} mins ago
                                            </div>
                                        </div>

                                        {/* Items List */}
                                        <div className="p-4 space-y-3 flex-1">
                                            {order.items.map((item, idx) => {
                                                const isDone = item.state === 'ready' || item.state === 'served';
                                                const isCurrentStage = (activeTab === 'to_cook' && item.state === 'to_cook') || (activeTab === 'preparing' && item.state === 'preparing');

                                                return (
                                                    <div key={item.id || idx}
                                                        onClick={() => activeTab !== 'ready' && handleItemClick(order, item)}
                                                        className={`flex justify-between items-start p-2 rounded cursor-pointer transition-colors ${isDone ? 'opacity-40' : 'hover:bg-white/5'} ${isDone ? '' : 'bg-[#252a3a]'}`}
                                                    >
                                                        <div className="flex gap-3">
                                                            <div className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold ${isDone ? 'bg-gray-700 text-gray-400' : 'bg-green-500/20 text-green-400 border border-green-500/30'}`}>
                                                                {item.quantity}
                                                            </div>
                                                            <div>
                                                                <div className={`text-sm font-medium ${isDone ? 'line-through text-gray-500' : 'text-gray-200'}`}>
                                                                    {item.product?.name || item.product_name}
                                                                </div>
                                                                {(item.variant?.name || item.variant_name) && <div className="text-[10px] text-gray-500">{item.variant?.name || item.variant_name}</div>}
                                                            </div>
                                                        </div>
                                                        {isCurrentStage && <div className="w-4 h-4 rounded-full border border-gray-600 group-hover:border-orange-500"></div>}
                                                        {isDone && <CheckCircle size={16} className="text-green-500" />}
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Action Footer */}
                                        {activeTab !== 'ready' && (
                                            <div onClick={() => handleOrderNextStage(order)}
                                                className="bg-[#252a3a] p-3 text-center text-gray-400 hover:bg-orange-600 hover:text-white cursor-pointer transition-colors text-sm font-bold uppercase tracking-wider border-t border-gray-800"
                                            >
                                                Mark {activeTab === 'to_cook' ? 'Cooking' : 'Ready'}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default KitchenDisplay;
