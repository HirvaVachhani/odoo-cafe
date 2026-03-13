import React, { useState, useEffect } from 'react';
import client from '../api/client';
import { Clock, CheckCircle, ChefHat, Utensils } from 'lucide-react';

const OrderDisplay = () => {
    const [orders, setOrders] = useState([]);

    // Poll for initial state and keep sync just in case
    useEffect(() => {
        fetchOrders();
        const interval = setInterval(fetchOrders, 10000);
        return () => clearInterval(interval);
    }, []);

    const fetchOrders = async () => {
        try {
            // Fetch all active orders
            const res = await client.get('/orders/');
            // Filter locally for relevant statuses
            const relevantOrders = res.data.filter(o =>
                o.status !== 'draft' &&
                o.status !== 'cancelled' &&
                // Show completed (paid) orders if they are not fully served
                // Hide only if all items are 'served'
                !o.items.every(i => i.state === 'served')
            );

            // Also fetch recently completed (Ready) orders?
            // Actually 'completed' status usually ends the lifecycle.
            // Let's rely on 'items state' logic effectively. 
            // If items are 'ready' but order not 'completed' (paid/served), it shows in Ready.
            setOrders(relevantOrders);
        } catch (e) { console.error(e); }
    };

    const [isConnected, setIsConnected] = useState(false);

    // WebSocket Connection
    useEffect(() => {
        let ws;
        let reconnectTimer;

        const connect = () => {
            ws = new WebSocket('ws://localhost:8000/ws/kitchen');

            ws.onopen = () => {
                console.log("OrderDisplay Connected");
                setIsConnected(true);
            };

            ws.onclose = () => {
                console.log("OrderDisplay Disconnected");
                setIsConnected(false);
                reconnectTimer = setTimeout(connect, 3000);
            };

            ws.onmessage = (event) => {
                try {
                    const msg = JSON.parse(event.data);
                    if (msg.event === 'new_order' || msg.event === 'update_order') {
                        // Re-fetch to ensure full data consistency
                        fetchOrders();
                    }
                } catch (e) { console.error(e); }
            };
        };

        connect();

        return () => {
            if (ws) ws.close();
            if (reconnectTimer) clearTimeout(reconnectTimer);
        };
    }, []);

    // Categorize Orders
    const getOrderStage = (order) => {
        const items = order.items || [];
        if (items.some(i => i.state === 'to_cook')) return 'queue';
        if (items.some(i => i.state === 'preparing')) return 'preparing';
        if (items.every(i => i.state === 'ready' || i.state === 'served')) return 'ready';
        return 'queue'; // Default
    };

    const queueOrders = orders.filter(o => getOrderStage(o) === 'queue').slice(0, 8); // Limit display
    const preparingOrders = orders.filter(o => getOrderStage(o) === 'preparing');
    const readyOrders = orders.filter(o => getOrderStage(o) === 'ready');

    return (
        <div className="min-h-screen bg-[#121212] text-white font-sans flex flex-col overflow-hidden">
            {/* Header */}
            <div className="bg-[#1a1f2e] border-b border-gray-800 p-6 flex justify-between items-center shadow-2xl z-10">
                <div className="flex items-center gap-4">
                    <div
                        onClick={() => window.open('/kitchen', '_blank')}
                        className="bg-orange-500 p-3 rounded-lg shadow-lg shadow-orange-500/20 cursor-pointer hover:bg-orange-600 transition-colors"
                        title="Open Kitchen Display"
                    >
                        <Utensils size={32} className="text-white" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-wider">ORDER STATUS</h1>
                        <p className="text-gray-400 text-sm tracking-widest uppercase">Real-time Updates</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-ping"></div>
                    <span className="text-red-400 font-bold text-sm uppercase tracking-wider">Live Feed</span>
                </div>
            </div>

            {/* Content Grid */}
            <div className="flex-1 p-8 grid grid-cols-3 gap-8 overflow-hidden">

                {/* COLUMN 1: QUEUE */}
                <div className="bg-[#1e1e1e]/50 rounded-2xl border border-gray-800 flex flex-col overflow-hidden backdrop-blur-sm">
                    <div className="bg-blue-900/30 p-4 border-b border-blue-500/30 flex items-center justify-center gap-3">
                        <Clock className="text-blue-400" />
                        <h2 className="text-xl font-bold text-blue-100 uppercase tracking-widest">In Queue</h2>
                    </div>
                    <div className="p-4 space-y-4 flex-1 overflow-y-auto">
                        {queueOrders.map(order => (
                            <div key={order.id} className="bg-[#2a2a2a] p-5 rounded-xl border-l-4 border-blue-500 shadow-lg animate-fade-in">
                                <h3 className="text-2xl font-bold text-white mb-1">{order.customer?.name !== 'Guest' ? order.customer?.name : order.order_number}</h3>
                                <div className="text-gray-500 text-sm font-mono">{order.order_number}</div>
                            </div>
                        ))}
                        {queueOrders.length === 0 && <div className="text-center text-gray-500 mt-10 italic">No orders in queue</div>}
                    </div>
                </div>

                {/* COLUMN 2: PREPARING */}
                <div className="bg-[#1e1e1e]/50 rounded-2xl border border-gray-800 flex flex-col overflow-hidden backdrop-blur-sm">
                    <div className="bg-orange-900/30 p-4 border-b border-orange-500/30 flex items-center justify-center gap-3">
                        <ChefHat className="text-orange-400" />
                        <h2 className="text-xl font-bold text-orange-100 uppercase tracking-widest">Preparing</h2>
                    </div>
                    <div className="p-4 space-y-4 flex-1 overflow-y-auto">
                        {preparingOrders.map(order => (
                            <div key={order.id} className="bg-[#2a2a2a] p-6 rounded-xl border-l-4 border-orange-500 shadow-lg animate-fade-in relative overflow-hidden group">
                                <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                                    <ChefHat size={48} />
                                </div>
                                <h3 className="text-3xl font-bold text-white mb-2">{order.customer?.name !== 'Guest' ? order.customer?.name : order.order_number}</h3>
                                <div className="flex items-center justify-between">
                                    <div className="text-gray-400 text-sm font-mono">{order.order_number}</div>
                                    <div className="text-orange-400 text-xs font-bold uppercase animate-pulse">Cooking...</div>
                                </div>
                            </div>
                        ))}
                        {preparingOrders.length === 0 && <div className="text-center text-gray-500 mt-10 italic opacity-50">Kitchen is clear</div>}
                    </div>
                </div>

                {/* COLUMN 3: READY */}
                <div className="bg-[#1e1e1e]/50 rounded-2xl border border-gray-800 flex flex-col overflow-hidden backdrop-blur-sm">
                    <div className="bg-green-900/30 p-4 border-b border-green-500/30 flex items-center justify-center gap-3">
                        <CheckCircle className="text-green-400" />
                        <h2 className="text-xl font-bold text-green-100 uppercase tracking-widest">Ready to Collect</h2>
                    </div>
                    <div className="p-4 space-y-4 flex-1 overflow-y-auto">
                        {readyOrders.map(order => (
                            <div key={order.id} className="bg-green-900/20 p-6 rounded-xl border-l-4 border-green-500 shadow-lg animate-slide-up relative">
                                <h3 className="text-4xl font-black text-white mb-2">{order.customer?.name !== 'Guest' ? order.customer?.name : order.order_number}</h3>
                                <div className="flex items-center justify-between">
                                    <div className="text-green-200/60 text-sm font-mono">{order.order_number}</div>
                                    <div className="bg-green-500 text-black text-xs font-bold px-3 py-1 rounded-full animate-bounce">PICK UP</div>
                                </div>
                            </div>
                        ))}
                        {readyOrders.length === 0 && <div className="text-center text-gray-500 mt-10 italic">No orders ready</div>}
                    </div>
                </div>
            </div>

            <div className="bg-[#0a0a0a] py-2 text-center text-gray-600 text-xs uppercase tracking-widest">
                Odoo Cafe • Order Monitor
            </div>
        </div>
    );
};

export default OrderDisplay;
