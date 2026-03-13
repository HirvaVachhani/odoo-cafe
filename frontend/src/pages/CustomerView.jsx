import React, { useState, useEffect, useRef } from 'react';
import QRCode from "react-qr-code";
import { Utensils, CheckCircle, ShoppingBag, ChefHat, Bell } from 'lucide-react';

const CustomerView = () => {
    // states: WELCOME, CART, PAYMENT, SUCCESS
    const [viewState, setViewState] = useState('WELCOME');
    const [cartData, setCartData] = useState({ items: [], total: 0, tax: 0, subtotal: 0 });
    const [paymentData, setPaymentData] = useState({ amount: 0, upi_string: '' });
    const [storeName, setStoreName] = useState('Odoo Cafe');

    // Status Tracking
    const [activeOrder, setActiveOrder] = useState(null); // { number: 'ORD-...' }
    const activeOrderRef = useRef(null);
    const [kitchenStatus, setKitchenStatus] = useState('preparing'); // preparing, ready

    useEffect(() => {
        const ws = new WebSocket('ws://localhost:8000/ws/kitchen');
        ws.onopen = () => console.log('Customer Display Connected');

        ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data);

                // 1. Handle Display State Changes (from POS)
                if (msg.event === 'customer_display_update') {
                    const { type, data, store_name } = msg.data;
                    setViewState(type);
                    if (store_name) setStoreName(store_name);

                    if (type === 'CART') setCartData(data);
                    if (type === 'PAYMENT') setPaymentData(data);
                    if (type === 'SUCCESS') {
                        // Start tracking this order
                        const newOrder = { number: data.order_number };
                        setActiveOrder(newOrder);
                        activeOrderRef.current = newOrder;
                        setKitchenStatus('preparing');
                    }
                    if (type === 'WELCOME') {
                        setActiveOrder(null); // Reset on new customer
                        activeOrderRef.current = null;
                    }
                }

                // 2. Handle Kitchen Updates (from Items Router)
                if (msg.event === 'update_order' || msg.event === 'new_order') {
                    // Only update if it matches our active order
                    const currentOrder = activeOrderRef.current;
                    if (currentOrder && msg.order_number === currentOrder.number) {
                        // Note: WS sends "state" for each item
                        const allReady = msg.items.every(i => i.state === 'ready' || i.state === 'served');
                        setKitchenStatus(allReady ? 'ready' : 'preparing');
                    }
                }

            } catch (e) { }
        };
        return () => ws.close();
    }, []); // Re-bind if activeOrder changes (actually activeOrder is in closure, so dependency needed)

    return (
        <div className="flex h-screen bg-[#121212] text-white font-sans overflow-hidden">
            {/* --- LEFT SIDEBAR (Fixed Branding) --- */}
            <div className="w-1/3 bg-[#1a1f2e] border-r border-gray-800 flex flex-col p-12 justify-between relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-orange-500 to-purple-600"></div>

                <div>
                    <div className="flex items-center gap-4 mb-8">
                        <div className="bg-orange-500 p-3 rounded-xl shadow-lg shadow-orange-500/20">
                            <Utensils className="text-white" size={32} />
                        </div>
                        <h1 className="text-3xl font-bold tracking-wide">{storeName}</h1>
                    </div>

                    <div className="space-y-6">
                        <div className="text-5xl font-bold leading-tight text-gray-200">
                            Welcome to <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-pink-500">
                                {storeName}
                            </span>
                        </div>
                        <p className="text-gray-400 text-lg">
                            Experience the best coffee and snacks in town.
                            Sit back while we prepare your order.
                        </p>
                    </div>
                </div>

                <div className="text-gray-500 text-sm flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    Powered by Odoo
                </div>
            </div>

            {/* --- RIGHT CONTENT (Dynamic) --- */}
            <div className="flex-1 bg-[#0a0a0a] flex flex-col relative">

                {/* STATE: WELCOME (Default) */}
                {viewState === 'WELCOME' && (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-20 animate-fade-in">
                        <ShoppingBag size={80} className="text-gray-700 mb-6" />
                        <h2 className="text-4xl font-bold text-gray-300 mb-4">Start Ordering</h2>
                        <p className="text-gray-500 text-xl">Your items will appear here...</p>
                    </div>
                )}

                {/* STATE: CART */}
                {viewState === 'CART' && (
                    <div className="flex-1 flex flex-col p-8 animate-slide-up h-full">
                        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
                            {cartData.items.map((item, idx) => (
                                <div key={idx} className="bg-[#1e1e1e]/50 p-3 rounded-lg flex items-center gap-4 border border-gray-800/50">
                                    <div className="w-12 h-12 bg-gray-800 rounded-md overflow-hidden shrink-0 relative border border-gray-700">
                                        {item.image_url ? (
                                            <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-600"><ShoppingBag size={16} /></div>
                                        )}
                                    </div>
                                    <div className="flex-1 flex justify-between items-center">
                                        <div>
                                            <div className="text-lg font-bold text-white leading-tight">{item.name}</div>
                                            <div className="text-gray-500 text-xs">{item.quantity} x ₹{item.price}</div>
                                        </div>
                                        <div className="text-lg font-bold text-white">
                                            ₹{(item.price * item.quantity).toFixed(2)}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-6 border-t border-gray-800 pt-6 space-y-2 shrink-0">
                            <div className="flex justify-between text-gray-400 text-sm">
                                <span>Subtotal</span>
                                <span>₹{cartData.subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-gray-400 text-sm">
                                <span>Tax</span>
                                <span>₹{cartData.tax.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-3xl font-bold text-white mt-4 pt-4 border-t border-gray-800">
                                <span>Total</span>
                                <span className="text-green-400">₹{cartData.total.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* STATE: PAYMENT */}
                {viewState === 'PAYMENT' && (
                    <div className="flex-1 flex flex-col items-center justify-center animate-fade-in p-12">
                        <h2 className="text-4xl font-bold mb-12 text-white">Scan to Pay</h2>

                        <div className="bg-white p-6 rounded-3xl shadow-[0_0_50px_rgba(255,255,255,0.1)]">
                            {paymentData.upi_string ? (
                                <QRCode value={paymentData.upi_string} size={300} />
                            ) : (
                                <div className="w-[300px] h-[300px] bg-gray-200 flex items-center justify-center text-black text-xl font-bold">
                                    Total: ₹{paymentData.amount}
                                </div>
                            )}
                        </div>

                        <div className="mt-12 text-center">
                            <div className="text-gray-500 text-xl font-medium mb-2">Total Amount</div>
                            <div className="text-6xl font-black text-white">₹{paymentData.amount}</div>
                        </div>
                    </div>
                )}

                {/* STATE: SUCCESS + KITCHEN STATUS */}
                {viewState === 'SUCCESS' && (
                    <div className="flex-1 flex flex-col items-center justify-center animate-fade-in relative z-10">
                        {/* Background Pulse if Ready */}
                        {kitchenStatus === 'ready' && (
                            <div className="absolute inset-0 bg-green-500/10 z-0 animate-pulse"></div>
                        )}

                        <div className={`w-32 h-32 rounded-full flex items-center justify-center mb-8 shadow-2xl z-10 transition-colors duration-500 ${kitchenStatus === 'ready' ? 'bg-green-500 shadow-green-500/50' : 'bg-green-600'}`}>
                            {kitchenStatus === 'ready' ? (
                                <Bell size={64} className="text-black animate-bounce" />
                            ) : (
                                <CheckCircle size={64} className="text-black" strokeWidth={4} />
                            )}
                        </div>

                        <h2 className="text-5xl font-bold text-white mb-6 z-10">
                            {kitchenStatus === 'ready' ? 'Order Ready!' : 'Thank You!'}
                        </h2>

                        <p className="text-gray-400 text-2xl max-w-md text-center mb-12 z-10">
                            {kitchenStatus === 'ready' ? 'Please collect your order from the counter.' : 'Your payment is complete.'}
                        </p>

                        {/* KITCHEN STATUS CARD */}
                        {activeOrder && (
                            <div className={`p-8 rounded-2xl border-2 z-10 w-[500px] text-center transition-all duration-500 transform ${kitchenStatus === 'ready' ? 'bg-green-900/40 border-green-500 scale-105' : 'bg-[#1e1e1e] border-orange-500/50'}`}>
                                <div className="text-gray-400 uppercase tracking-widest text-sm mb-2">Order Status</div>
                                <div className={`text-4xl font-bold flex items-center justify-center gap-4 ${kitchenStatus === 'ready' ? 'text-green-400' : 'text-orange-400'}`}>
                                    {kitchenStatus === 'ready' ? (
                                        <> <CheckCircle size={36} /> Ready to Serve </>
                                    ) : (
                                        <> <ChefHat size={36} className="animate-bounce-slow" /> Preparing... </>
                                    )}
                                </div>
                                <div className="mt-4 pt-4 border-t border-gray-700 text-gray-500 font-mono">
                                    Order Number: <span className="text-white font-bold">{activeOrder.number}</span>
                                </div>
                            </div>
                        )}

                    </div>
                )}

            </div>
        </div>
    );
};

export default CustomerView;
