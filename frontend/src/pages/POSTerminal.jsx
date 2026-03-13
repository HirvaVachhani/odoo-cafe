import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import client from '../api/client';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import {
    Grid, Search, Plus, ShoppingBag, Clock, CheckCircle,
    ArrowLeft, Users, CreditCard, Banknote, QrCode,
    ChevronRight, Mail, Printer, Check, X, FileText, Utensils, Lock, Loader2
} from 'lucide-react';
import QRCode from "react-qr-code";

const POSTerminal = () => {
    const { user } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    // Resume Config from LocalStorage if available, else use passed state, else default to 1
    const [configId] = useState(() => {
        const stateId = location.state?.configId;
        const storedId = localStorage.getItem('pos_config_id');
        return stateId || (storedId ? parseInt(storedId) : 1);
    });

    useEffect(() => {
        localStorage.setItem('pos_config_id', configId);
    }, [configId]);

    const {
        cart, addToCart, updateQuantity, cartTotal, clearCart,
        selectedTable, setSelectedTable, session, setSession,
        customer, setCustomer
    } = useCart();

    // Data lists
    const [floors, setFloors] = useState([]);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [customersList, setCustomersList] = useState([]);
    const [ordersList, setOrdersList] = useState([]);
    const [activeCategory, setActiveCategory] = useState('All');

    // UI States
    const [activeTab, setActiveTab] = useState('tables');

    // Payment UI
    const [showPaymentScreen, setShowPaymentScreen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [upiQR, setUpiQR] = useState(null);
    const [paymentSuccess, setPaymentSuccess] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    // Store Info
    const [storeName, setStoreName] = useState('Odoo Cafe');

    // Customer Modal
    const [showCustomerModal, setShowCustomerModal] = useState(false);
    const [customerSearch, setCustomerSearch] = useState('');
    const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
    const [newCustomer, setNewCustomer] = useState({ name: '', email: '', phone: '' });

    // Receipt
    const [showReceipt, setShowReceipt] = useState(false);

    const [currentOrder, setCurrentOrder] = useState(null);


    // Card Payment State
    const [cardDetails, setCardDetails] = useState({ number: '', expiry: '', cvv: '', name: '' });
    const [cardErrors, setCardErrors] = useState({});

    // Real-time Clock
    const [currentTime, setCurrentTime] = useState(new Date());
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        loadData();

        // Listen for Table Updates
        const ws = new WebSocket('ws://localhost:8000/ws/kitchen');
        ws.onopen = () => console.log("Connected to Sync Stream");
        ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data);
                if (msg.event === 'tables_updated') {
                    console.log("Tables Updated - Refreshing Data");
                    loadData();
                }
            } catch (e) { }
        };
        return () => ws.close();
    }, []);

    // Validators
    const luhnCheck = (val) => {
        let checksum = 0;
        let j = 1;
        for (let i = val.length - 1; i >= 0; i--) {
            let calc = 0;
            calc = Number(val.charAt(i)) * j;
            if (calc > 9) {
                checksum = checksum + 1;
                calc = calc - 10;
            }
            checksum = checksum + calc;
            if (j == 1) { j = 2 } else { j = 1 };
        }
        return (checksum % 10) == 0;
    };

    const validateCard = () => {
        const errors = {};
        // Number
        const cleanNum = cardDetails.number.replace(/\s/g, '');
        if (!/^\d{16}$/.test(cleanNum)) errors.number = "Must be 16 digits";
        else if (!luhnCheck(cleanNum)) errors.number = "Invalid Card Number";

        // Expiry
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardDetails.expiry)) errors.expiry = "MM/YY format";
        else {
            const [m, y] = cardDetails.expiry.split('/').map(Number);
            const now = new Date();
            const year = 2000 + y;
            const month = m - 1;
            const exp = new Date(year, month + 1, 0); // end of month
            if (exp < now) errors.expiry = "Expired";
        }

        // CVV
        if (!/^\d{3,4}$/.test(cardDetails.cvv)) errors.cvv = "3 or 4 digits";

        setCardErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const updateCustomerDisplay = async (type, data = {}) => {
        try {
            await client.post('/ws/broadcast', {
                event: 'customer_display_update',
                data: { type, data, store_name: storeName }
            });
        } catch (e) { }
    };

    useEffect(() => {
        if (paymentSuccess) {
            updateCustomerDisplay('SUCCESS', {
                order_number: currentOrder?.order_number,
                table: currentOrder?.table?.table_number
            });
        } else if (showPaymentScreen) {
            // Recalculate UPI String if needed or pass generic
            const upiString = paymentMethod === 'upi'
                ? `upi://pay?pa=vegadasamarth1111@okaxis&pn=OdooCafe&am=${cartTotal.toFixed(2)}&cu=INR`
                : '';
            updateCustomerDisplay('PAYMENT', { amount: cartTotal.toFixed(2), upi_string: upiString });
        } else if (cart.length > 0) {
            updateCustomerDisplay('CART', {
                items: cart.map(i => ({
                    name: i.product.name,
                    price: itemPrice(i),
                    quantity: i.quantity,
                    image_url: i.product.image_url
                })),
                subtotal: cartTotal,
                tax: 0,
                total: cartTotal
            });
        } else {
            updateCustomerDisplay('WELCOME');
        }
    }, [cart, showPaymentScreen, paymentSuccess, paymentMethod, cartTotal]);

    const itemPrice = (item) => (item.variant ? item.variant.extra_price + item.product.price : item.product.price);

    const loadData = async () => {
        try {
            const [fRes, pRes, cRes, custRes] = await Promise.all([
                client.get('/floors/'),
                client.get('/products/'),
                client.get('/categories/'),
                client.get('/customers/')
            ]);

            const relevantFloors = fRes.data.filter(f =>
                f.pos_configs && f.pos_configs.some(c => c.id === configId)
            );

            setFloors(relevantFloors);
            setProducts(pRes.data);
            setCategories([{ name: 'All' }, ...cRes.data]);
            setCustomersList(custRes.data);

            if (!session) {
                client.post('/pos/sessions', { user_id: 1, config_id: configId })
                    .then(res => setSession(res.data))
                    .catch(e => console.error("Session Init Failed", e));
            }
            // Extract Store Name
            const myConfig = fRes.data.flatMap(f => f.pos_configs || []).find(c => c.id === configId);
            if (myConfig) setStoreName(myConfig.name);

        } catch (err) { console.error(err); }
    };

    const handleTableSelect = (table) => {
        if (table.is_booked) {
            alert("This table is currently booked.");
            return;
        }
        setSelectedTable(table);
        setActiveTab('register');
        if (!customer) {
            setShowCustomerModal(true);
        }
    };

    const handleProductClick = (product) => {
        if (!customer) {
            alert("Please select a customer first!");
            setShowCustomerModal(true);
            return;
        }
        addToCart(product);
    };

    const handleToggleBook = async (e, table) => {
        e.preventDefault();
        try {
            await client.put(`/floors/tables/${table.id}`, { is_booked: !table.is_booked });
            loadData(); // Refresh to show new status
        } catch (e) {
            console.error(e);
            alert("Failed to update status");
        }
    };

    const handleSendToKitchen = async () => {
        if (!session || cart.length === 0) return;
        try {
            const itemsPayload = cart.map(item => ({
                product_id: item.product.id,
                variant_id: item.variant?.id,
                quantity: item.quantity
            }));
            const payload = {
                session_id: session.id,
                table_id: selectedTable?.id,
                customer_id: customer?.id,
                items: itemsPayload
            };
            const res = await client.post('/orders/', payload);
            await client.post(`/orders/${res.data.id}/confirm`);

            alert(`Order ${res.data.order_number} sent to Kitchen`);
            clearCart();
            setCustomer(null);
            setSelectedTable(null);
            setActiveTab('tables');
        } catch (e) {
            console.error(e);
            alert("Failed to send order");
        }
    };

    const handleProceedToPayment = async () => {
        if (!session || cart.length === 0) return;
        setShowPaymentScreen(true);
        try {
            const itemsPayload = cart.map(item => ({
                product_id: item.product.id,
                variant_id: item.variant?.id,
                quantity: item.quantity
            }));
            const payload = {
                session_id: session.id,
                table_id: selectedTable?.id,
                customer_id: customer?.id,
                items: itemsPayload
            };
            const res = await client.post('/orders/', payload);
            setCurrentOrder(res.data);
        } catch (e) { console.error(e); }
    };

    const handleValidatePayment = async () => {
        if (!currentOrder) return;

        if (paymentMethod === 'card') {
            if (!validateCard()) return;
        }

        setIsProcessing(true); // Start animation

        try {
            await client.post(`/orders/${currentOrder.id}/pay`, {
                amount: cartTotal,
                method: paymentMethod,
                transaction_id: paymentMethod === 'upi' ? `UPI-${Date.now()}` : null
            });
            await client.post(`/orders/${currentOrder.id}/confirm`);

            // Refresh customers to update Total Sales dynamically
            client.get('/customers/').then(res => {
                setCustomersList(res.data);
                if (customer) {
                    const updated = res.data.find(c => c.id === customer.id);
                    if (updated) setCustomer(updated);
                }
            });

            // Minimum delay for animation (1.5s)
            await new Promise(resolve => setTimeout(resolve, 1500));

            setIsProcessing(false);
            setPaymentSuccess(true);

            // Force refresh session to update sales display
            client.get('/pos/sessions').then(res => {
                const mySession = res.data.find(s => s.id === session?.id);
                if (mySession) setSession(mySession);
            });

        } catch (err) {
            console.error(err);
            setIsProcessing(false);
            alert("Payment Failed");
        }
    };

    const handleFinalize = async (action) => {
        if (action === 'email') {
            if (!currentOrder) return;

            let targetEmail = customer?.email;
            if (!targetEmail) {
                targetEmail = prompt("Enter email address to send receipt:");
                if (!targetEmail) return;
            }

            try {
                await client.post(`/orders/${currentOrder.id}/email_receipt`, { email: targetEmail });
                alert(`Receipt sent successfully to ${targetEmail}`);
            } catch (e) {
                console.error(e);
                alert("Failed to send email. Ensure backend has email config.");
            }
            return;
        } else if (action === 'print') {
            setShowReceipt(true);
            return; // Don't close yet
        }

        clearCart();
        setCustomer(null);
        setSelectedTable(null);
        setCurrentOrder(null);
        setPaymentSuccess(false);
        setShowPaymentScreen(false);
        setActiveTab('tables');
    };

    const loadOrdersHistory = async () => {
        if (!session) return;
        try {
            const res = await client.get('/orders/');
            setOrdersList(res.data.slice(0, 20));
        } catch (e) { }
    };

    useEffect(() => {
        if (activeTab === 'orders') loadOrdersHistory();
    }, [activeTab]);

    const filteredProducts = activeCategory === 'All'
        ? products
        : products.filter(p => p.category === activeCategory);

    const filteredCustomers = customersList.filter(c =>
        c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
        c.phone?.includes(customerSearch)
    );

    return (
        <div className="flex flex-col h-screen bg-[#121212] text-white font-sans animate-fade-in overflow-hidden print:bg-white print:text-black print:h-auto">

            {/* --- RECEIPT PRINT VIEW (Visible ONLY when printing or in Preview Modal) --- */}
            {(showReceipt) && (
                <div className="fixed inset-0 bg-black/90 z-[100] flex items-center justify-center print:static print:bg-white print:z-auto">
                    <div className="bg-white text-black p-8 w-96 font-mono text-sm shadow-2xl relative print:w-full print:shadow-none print:p-0">
                        {/* No-Print Close Button */}
                        <button onClick={() => { setShowReceipt(false); handleFinalize('close'); }} className="absolute -top-12 right-0 text-white hover:text-red-400 print:hidden flex items-center gap-2">
                            <X /> Close & Next
                        </button>
                        <button onClick={() => window.print()} className="absolute -top-12 left-0 text-white hover:text-green-400 print:hidden flex items-center gap-2">
                            <Printer /> Print Now
                        </button>

                        {/* Receipt Content */}
                        <div className="text-center mb-6">
                            <div className="text-2xl font-bold uppercase tracking-wider mb-2 flex items-center justify-center gap-2">
                                ☕ Odoo Cafe
                            </div>
                            <div className="text-xs text-gray-500">
                                123, Tech Park, Satellite<br />
                                Ahmedabad, Gujarat, 380015<br />
                                Tel: +91 98765 43210
                            </div>
                        </div>

                        <div className="border-t-2 border-dashed border-gray-300 my-4"></div>

                        <div className="flex justify-between mb-1">
                            <span>Date:</span>
                            <span>{new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}</span>
                        </div>
                        <div className="flex justify-between mb-1">
                            <span>Invoice:</span>
                            <span className="font-bold">{currentOrder?.order_number || 'ORD-000'}</span>
                        </div>
                        <div className="flex justify-between mb-1">
                            <span>Table:</span>
                            <span>{selectedTable?.table_number || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between mb-4">
                            <span>Server:</span>
                            <span>{user?.name || 'Staff'}</span>
                        </div>

                        {customer && (
                            <div className="mb-4 border border-gray-200 p-2 rounded">
                                <div className="font-bold border-b border-gray-200 mb-1">Customer</div>
                                <div>{customer.name}</div>
                                <div className="text-xs">{customer.phone}</div>
                            </div>
                        )}

                        <div className="border-t-2 border-dashed border-gray-300 my-4"></div>

                        <table className="w-full text-left mb-6">
                            <thead>
                                <tr className="uppercase text-xs border-b border-black">
                                    <th className="py-1">Item</th>
                                    <th className="text-right">Qty</th>
                                    <th className="text-right">Amt</th>
                                </tr>
                            </thead>
                            <tbody>
                                {cart.map((item, idx) => (
                                    <tr key={idx}>
                                        <td className="py-2 pr-2">
                                            <div className="font-bold">{item.product.name}</div>
                                        </td>
                                        <td className="text-right align-top py-2">{item.quantity}</td>
                                        <td className="text-right align-top py-2 font-bold">
                                            {((item.variant ? item.variant.extra_price + item.product.price : item.product.price) * item.quantity).toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className="border-t-2 border-black my-2"></div>

                        <div className="flex justify-between text-lg font-bold mb-2">
                            <span>TOTAL</span>
                            <span>₹{cartTotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-xs text-gray-600 mb-6">
                            <span>Payment Method:</span>
                            <span className="uppercase">{paymentMethod}</span>
                        </div>

                        <div className="text-center text-xs space-y-2 mt-8">
                            <div>THANK YOU FOR VISITING!</div>
                            <div className="font-bold">Please come again</div>
                            <div className="text-[10px] text-gray-400 mt-4">{new Date().toISOString()}</div>
                        </div>
                    </div>
                </div>
            )}

            {/* --- MAIN UI (Hidden when printing) --- */}
            <div className={`flex flex-col h-full print:hidden`}>
                {/* Top Bar */}
                <div className="h-16 bg-[#1e1e1e] border-b border-gray-700 flex items-center px-4 justify-between shrink-0 z-20">
                    <div className="flex items-center space-x-6">
                        <button onClick={() => navigate('/')} className="text-gray-400 hover:text-white transition-colors">
                            <ArrowLeft size={24} />
                        </button>

                        <div className="flex bg-[#252525] rounded-lg p-1 border border-gray-700">
                            {['tables', 'register', 'orders'].map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`px-6 py-2 rounded-md text-sm font-bold uppercase tracking-wider transition-all ${activeTab === tab
                                        ? 'bg-purple-600 text-white shadow-lg'
                                        : 'text-gray-400 hover:text-white hover:bg-[#333]'
                                        }`}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Clock & Session Info */}
                    <div className="flex items-center gap-6">
                        {/* Session Timer */}
                        {session && (
                            <div className="flex flex-col items-end hidden md:flex">
                                <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Session Active</span>
                                <span className="text-emerald-400 font-mono font-bold text-sm">
                                    {(() => {
                                        if (!session.start_at) return 'Just Started';
                                        const start = new Date(session.start_at);
                                        const diff = Math.floor((currentTime - start) / 1000); // seconds
                                        const h = Math.floor(diff / 3600).toString().padStart(2, '0');
                                        const m = Math.floor((diff % 3600) / 60).toString().padStart(2, '0');
                                        return `${h}h ${m}m`;
                                    })()}
                                </span>
                                {/* Debug Session Info */}
                                <span className="text-[10px] text-gray-600 mt-1">
                                    ID: {session.id} | <span className="text-green-500">₹{session.total_sales || 0}</span>
                                </span>
                            </div>
                        )}

                        {/* Real-time Clock */}
                        <div className="flex items-center gap-3 bg-[#252525] px-4 py-2 rounded-lg border border-gray-700">
                            <Clock className="text-purple-400" size={20} />
                            <div className="flex flex-col leading-none">
                                <span className="font-bold text-white text-lg tracking-widest font-mono">
                                    {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                                <span className="text-[10px] text-gray-500 font-bold uppercase text-right">
                                    {currentTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 pl-6 border-l border-gray-700">
                            <div className="text-right hidden md:block">
                                <div className="text-sm font-bold text-white">POS {configId}</div>
                                <div className="text-xs text-green-400">● Online</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex-1 overflow-hidden relative">

                    {/* --- TABLE VIEW --- */}
                    {activeTab === 'tables' && (
                        <div className="h-full overflow-y-auto p-8 animate-fade-in">
                            <h2 className="text-2xl font-bold text-gray-300 mb-6 flex items-center gap-2">
                                <Grid className="text-purple-500" /> Floor View
                            </h2>
                            {floors.length === 0 ? (
                                <div className="text-center text-gray-500 mt-20">
                                    <p>No floors configured.</p>
                                    <p className="text-xs mt-2">Go to Dashboard &gt; Floor Plan to configure.</p>
                                </div>
                            ) : (
                                <div className="space-y-12">
                                    {floors.map(floor => (
                                        <div key={floor.id}>
                                            <div className="flex items-center mb-4">
                                                <span className="text-lg font-bold text-gray-400 uppercase tracking-widest">{floor.name}</span>
                                                <div className="h-px bg-gray-700 flex-1 ml-4"></div>
                                            </div>
                                            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-6">
                                                {floor.tables.map(table => {
                                                    const isLocked = table.is_booked || !table.active;
                                                    return (
                                                        <button
                                                            key={table.id}
                                                            onClick={() => handleTableSelect(table)}
                                                            onContextMenu={(e) => handleToggleBook(e, table)}
                                                            className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center transition-all duration-200 relative group overflow-hidden
                                                                ${selectedTable?.id === table.id ? 'border-purple-500 shadow-lg' : 'border-gray-700 hover:border-gray-500'}
                                                                ${isLocked ? 'opacity-80 cursor-not-allowed border-red-900' : 'bg-[#1e1e1e]'}
                                                            `}
                                                        >
                                                            {/* Background Image */}
                                                            {table.image_url && (
                                                                <div className="absolute inset-0">
                                                                    <img src={table.image_url} alt="Table" className={`w-full h-full object-cover transition-opacity duration-300 ${isLocked ? 'grayscale opacity-20' : 'opacity-40 group-hover:opacity-60'}`} />
                                                                    <div className="absolute inset-0 bg-black/40"></div>
                                                                </div>
                                                            )}

                                                            <div className="relative z-10 flex flex-col items-center">
                                                                <span className="text-3xl font-black text-white drop-shadow-lg">{table.table_number}</span>
                                                                <span className="text-xs text-gray-200 font-bold bg-black/50 px-2 py-0.5 rounded mt-1">{table.seats} Seats</span>

                                                                {isLocked && (
                                                                    <div className="mt-2 flex flex-col items-center text-red-500 animate-pulse">
                                                                        <Lock size={24} fill="currentColor" />
                                                                        <span className="text-[10px] font-bold uppercase tracking-wider bg-black/80 px-1 rounded mt-1">Booked</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            <p className="text-xs text-center text-gray-500 mt-4 italic">Tip: Right-click (or long press) a table to toggle "Booked" status.</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* --- REGISTER VIEW --- */}
                    {activeTab === 'register' && (
                        <div className="flex h-full animate-fade-in">
                            {/* Product Grid */}
                            <div className="flex-1 bg-[#121212] flex flex-col">
                                <div className="h-16 border-b border-gray-800 flex items-center px-4 space-x-3 overflow-x-auto custom-scrollbar shrink-0">
                                    {/* Dynamic Color Map from DB */}
                                    {(() => {
                                        const getCatStyle = (cat) => {
                                            // Default Logic if no color
                                            if (!cat.color || cat.name === 'All') {
                                                return {
                                                    active: 'bg-white text-black shadow-lg shadow-white/20',
                                                    inactive: 'text-gray-300 border-gray-600 hover:bg-gray-800 hover:border-gray-400'
                                                };
                                            }

                                            // Extract base color (e.g. 'bg-cyan-500' -> 'cyan')
                                            // Matches bg-X-Y
                                            const match = cat.color.match(/bg-([a-z]+)-(\d+)/);
                                            if (!match) return { active: 'bg-purple-600 text-white', inactive: 'text-gray-400 border-gray-700' };

                                            const colorName = match[1]; // cyan, orange, etc.

                                            // Construct theme
                                            return {
                                                active: `${cat.color} ${['yellow', 'cyan', 'lime', 'amber', 'orange', 'green'].includes(colorName) ? 'text-black' : 'text-white'} shadow-[0_0_15px] shadow-${colorName}-500/50`,
                                                inactive: `text-${colorName}-400 border-${colorName}-500/30 hover:bg-${colorName}-500/10 hover:border-${colorName}-500`
                                            };
                                        };

                                        return categories.map(cat => {
                                            const style = getCatStyle(cat);
                                            return (
                                                <button key={cat.id || 'all'} onClick={() => setActiveCategory(cat.name)}
                                                    className={`px-5 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap border ${activeCategory === cat.name ? style.active + ' scale-105' : style.inactive + ' bg-transparent'
                                                        }`}
                                                >
                                                    {cat.name}
                                                </button>
                                            )
                                        });
                                    })()}
                                </div>
                                <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 content-start custom-scrollbar">
                                    {filteredProducts.map(product => (
                                        <div key={product.id} onClick={() => handleProductClick(product)}
                                            className="bg-[#1e1e1e] hover:bg-[#2a2a2a] rounded-xl cursor-pointer border border-gray-700 hover:border-purple-500 group overflow-hidden flex flex-col h-56 transition-all shadow-lg active:scale-95"
                                        >
                                            <div className="h-32 bg-gray-800 relative w-full">
                                                {product.image_url ? (
                                                    <img src={product.image_url} alt={product.name} className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-500" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-gray-500 bg-gray-800/50"><Utensils /></div>
                                                )}
                                                <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md px-2 py-1 rounded text-green-400 font-bold text-sm shadow-md border border-white/10">
                                                    ₹{product.price}
                                                </div>
                                            </div>
                                            <div className="p-4 flex-1 flex flex-col justify-center">
                                                <h3 className="font-bold text-gray-200 group-hover:text-white leading-tight line-clamp-2">{product.name}</h3>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Cart Sidebar */}
                            <div className="w-[400px] bg-[#1a1a1a] border-l border-gray-800 flex flex-col h-full shadow-2xl z-20">
                                <div className="p-4 border-b border-gray-800 bg-[#202020]">
                                    <div className="flex justify-between items-center mb-2">
                                        <div className="text-white font-bold text-xl">{selectedTable ? `Table ${selectedTable.table_number}` : 'No Table'}</div>
                                        <button onClick={() => setShowCustomerModal(true)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${customer ? 'bg-purple-600 text-white' : 'bg-[#333] text-gray-400 hover:text-white'}`}>
                                            <Users size={14} /> {customer ? customer.name : 'Customer'}
                                        </button>
                                    </div>
                                </div>

                                <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                                    {cart.map((item, idx) => (
                                        <div key={idx} className="bg-[#252525] p-3 rounded-lg flex justify-between items-center group border border-transparent hover:border-gray-600">
                                            <div>
                                                <div className="text-white font-medium text-sm">{item.product.name}</div>
                                                <div className="text-xs text-gray-500">₹{item.product.price} x {item.quantity}</div>
                                            </div>
                                            <div className="flex items-center gap-3 bg-[#151515] rounded px-1 py-0.5">
                                                <button onClick={() => updateQuantity(item.product.id, item.variant?.id, -1)} className="text-gray-400 hover:text-white px-2">-</button>
                                                <span className="text-sm font-bold w-4 text-center">{item.quantity}</span>
                                                <button onClick={() => updateQuantity(item.product.id, item.variant?.id, 1)} className="text-gray-400 hover:text-white px-2">+</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="p-6 bg-[#202020] border-t border-gray-800 shrink-0">
                                    <div className="flex justify-between text-3xl font-bold text-white mb-6">
                                        <span>Total</span>
                                        <span className="text-green-400">₹{cartTotal.toFixed(2)}</span>
                                    </div>
                                    <div className="flex gap-4">
                                        <button onClick={handleSendToKitchen} disabled={cart.length === 0} className="flex-1 bg-orange-600 hover:bg-orange-500 text-white py-4 rounded-lg font-bold text-lg disabled:opacity-50 transition-colors">
                                            Kitchen
                                        </button>
                                        <button onClick={handleProceedToPayment} disabled={cart.length === 0} className="flex-1 bg-green-600 hover:bg-green-500 text-white py-4 rounded-lg font-bold text-lg disabled:opacity-50 transition-colors">
                                            Payment
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* --- ORDERS VIEW --- */}
                    {activeTab === 'orders' && (
                        <div className="h-full overflow-y-auto p-8 animate-fade-in">
                            <h2 className="text-2xl font-bold text-gray-300 mb-6 flex items-center gap-2"><Clock className="text-blue-500" /> Orders</h2>
                            <div className="grid gap-4">
                                {ordersList.map(order => (
                                    <div key={order.id} className="bg-[#1e1e1e] p-4 rounded-xl border border-gray-700 flex justify-between items-center">
                                        <span className="text-lg font-bold text-white">{order.order_number}</span>
                                        <span className="text-xl font-bold text-white">₹{order.total_amount.toFixed(2)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* --- CUSTOMER MODAL --- */}
                {
                    showCustomerModal && (
                        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in">
                            <div className="bg-[#1e1e1e] w-[600px] max-h-[80vh] rounded-2xl border border-gray-700 shadow-2xl flex flex-col">
                                <div className="p-4 border-b border-gray-700 flex justify-between items-center text-white">
                                    <h3 className="text-xl font-bold">{isCreatingCustomer ? 'New Customer' : 'Select Customer'}</h3>
                                    <button onClick={() => { setShowCustomerModal(false); setIsCreatingCustomer(false); }}><X className="text-gray-400" /></button>
                                </div>

                                {!isCreatingCustomer ? (
                                    <>
                                        <div className="p-4 border-b border-gray-700 flex gap-2">
                                            <div className="bg-[#252525] flex-1 flex items-center px-3 py-2 rounded-lg border border-gray-600">
                                                <Search size={20} className="text-gray-500 mr-2" />
                                                <input autoFocus placeholder="Search Customer..." className="bg-transparent outline-none flex-1 text-white"
                                                    value={customerSearch} onChange={e => setCustomerSearch(e.target.value)} />
                                            </div>
                                            <button onClick={() => setIsCreatingCustomer(true)} className="bg-purple-600 hover:bg-purple-500 text-white px-4 rounded-lg font-bold">
                                                <Plus size={20} />
                                            </button>
                                        </div>
                                        <div className="flex-1 overflow-y-auto p-2 cursor-pointer custom-scrollbar">
                                            <div onClick={() => { setCustomer(null); setShowCustomerModal(false); }} className="p-3 text-red-400 font-bold hover:bg-[#252525] rounded-lg">
                                                Deselect Customer
                                            </div>
                                            {filteredCustomers.map(c => (
                                                <div key={c.id} onClick={() => { setCustomer(c); setShowCustomerModal(false); }}
                                                    className={`p-3 rounded-lg flex justify-between items-center hover:bg-[#2a2a2a] border-b border-gray-800 last:border-0 ${customer?.id === c.id ? 'bg-[#2a2a2a] border-l-4 border-purple-500' : ''}`}
                                                >
                                                    <div>
                                                        <div className="text-white font-bold">{c.name}</div>
                                                        <div className="text-xs text-gray-500">
                                                            {c.email} • {c.phone}
                                                            <span className="block text-green-400 font-bold mt-0.5">Total Spend: ₹{c.total_sales?.toFixed(2)}</span>
                                                        </div>
                                                    </div>
                                                    {customer?.id === c.id && <Check className="text-purple-500" size={20} />}
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                ) : (
                                    <div className="p-6 space-y-4">
                                        <div>
                                            <label className="text-gray-400 text-sm">Name</label>
                                            <input className="w-full bg-[#252525] border border-gray-600 rounded p-2 text-white outline-none focus:border-purple-500"
                                                value={newCustomer.name} onChange={e => setNewCustomer({ ...newCustomer, name: e.target.value })} />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-gray-400 text-sm">Email</label>
                                                <input className="w-full bg-[#252525] border border-gray-600 rounded p-2 text-white outline-none focus:border-purple-500"
                                                    value={newCustomer.email} onChange={e => setNewCustomer({ ...newCustomer, email: e.target.value })} />
                                            </div>
                                            <div>
                                                <label className="text-gray-400 text-sm">Phone</label>
                                                <input className="w-full bg-[#252525] border border-gray-600 rounded p-2 text-white outline-none focus:border-purple-500"
                                                    value={newCustomer.phone} onChange={e => setNewCustomer({ ...newCustomer, phone: e.target.value })} />
                                            </div>
                                        </div>
                                        <div className="flex justify-end gap-3 mt-4">
                                            <button onClick={() => setIsCreatingCustomer(false)} className="px-4 py-2 text-gray-400 hover:text-white">Cancel</button>
                                            <button onClick={async () => {
                                                if (!newCustomer.name) return alert("Name required");
                                                try {
                                                    const res = await client.post('/customers/', newCustomer);
                                                    setCustomersList([...customersList, res.data]);
                                                    setCustomer(res.data);
                                                    setNewCustomer({ name: '', email: '', phone: '' });
                                                    setIsCreatingCustomer(false);
                                                    setShowCustomerModal(false);
                                                } catch (e) { alert("Error creating customer"); }
                                            }} className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-2 rounded-lg font-bold">
                                                Save Customer
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )
                }

                {/* --- PAYMENT SCREEN (Full Overlay) --- */}
                {
                    showPaymentScreen && (
                        <div className="fixed inset-0 bg-[#121212] z-50 flex animate-slide-up">
                            {/* Left: Methods */}
                            <div className="w-1/3 border-r border-gray-800 p-8 flex flex-col justify-center space-y-4">
                                <h2 className="text-gray-400 uppercase font-bold tracking-widest text-sm mb-4">Payment Method</h2>
                                {[
                                    { id: 'cash', label: 'Cash', icon: Banknote },
                                    { id: 'card', label: 'Card', icon: CreditCard },
                                    { id: 'upi', label: 'UPI QR', icon: QrCode },
                                ].map(m => (
                                    <button key={m.id} onClick={() => setPaymentMethod(m.id)}
                                        className={`flex items-center gap-4 p-6 rounded-xl border text-xl font-bold transition-all ${paymentMethod === m.id ? 'bg-white text-black border-white' : 'bg-[#1e1e1e] text-gray-400 border-gray-700 hover:border-gray-500'}`}
                                    >
                                        <m.icon size={28} /> {m.label}
                                    </button>
                                ))}
                            </div>

                            {/* Right: Validation & Numpad Area */}
                            <div className="flex-1 flex flex-col items-center justify-center p-12 bg-[#0a0a0a] relative">
                                {isProcessing ? (
                                    <div className="flex flex-col items-center justify-center animate-fade-in">
                                        <div className="relative">
                                            <div className="w-24 h-24 border-4 border-[#333] border-t-purple-600 rounded-full animate-spin"></div>
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                <Loader2 size={40} className="text-purple-500 animate-pulse" />
                                            </div>
                                        </div>
                                        <h2 className="mt-8 text-2xl font-bold text-white tracking-widest uppercase animate-pulse">Verifying Payment...</h2>
                                        <p className="text-gray-500 mt-2 text-sm">Please do not refresh the page</p>
                                    </div>
                                ) : (
                                    <>
                                        <button onClick={() => setShowPaymentScreen(false)} className="absolute top-8 right-8 text-gray-500 hover:text-white"><X size={32} /></button>

                                        <div className="mb-12 text-center">
                                            <div className="text-gray-500 text-xl font-medium mb-2">Total Amount</div>
                                            <div className="text-7xl font-bold text-white tracking-tight">₹{cartTotal.toFixed(2)}</div>
                                            {customer && <div className="mt-4 text-purple-400 font-bold flex items-center justify-center gap-2"><Users size={20} /> {customer.name}</div>}
                                        </div>

                                        {paymentMethod === 'upi' && (
                                            <div className="bg-white p-6 rounded-3xl mb-8 animate-fade-in shadow-2xl items-center flex flex-col">
                                                <div style={{ height: "auto", margin: "0 auto", maxWidth: 256, width: "100%" }}>
                                                    <QRCode
                                                        size={256}
                                                        style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                                                        value={`upi://pay?pa=vegadasamarth1111@okaxis&pn=OdooCafe&am=${cartTotal.toFixed(2)}&cu=INR`}
                                                        viewBox={`0 0 256 256`}
                                                    />
                                                </div>
                                                <div className="text-center text-black font-bold mt-4 text-lg">Scan to Pay via UPI</div>
                                                <div className="text-gray-500 text-xs mt-1">GPay • PhonePe • Paytm</div>
                                            </div>
                                        )}

                                        {paymentMethod === 'card' && (
                                            <div className="w-full max-w-md space-y-4 mb-8 text-left animate-fade-in bg-[#1a1a1a] p-8 rounded-2xl border border-gray-800 shadow-xl">
                                                <div className="flex justify-between items-center mb-4">
                                                    <h3 className="text-gray-400 font-bold uppercase text-xs tracking-widest">Card Details</h3>
                                                    <div className="flex gap-2">
                                                        <div className="w-8 h-5 bg-blue-500 rounded opacity-50"></div>
                                                        <div className="w-8 h-5 bg-red-500 rounded opacity-50"></div>
                                                        <div className="w-8 h-5 bg-yellow-500 rounded opacity-50"></div>
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="text-gray-500 text-xs font-bold mb-1 block">Card Number</label>
                                                    <div className="relative">
                                                        <CreditCard className="absolute left-3 top-3.5 text-gray-500" size={18} />
                                                        <input
                                                            className={`w-full bg-[#111] border ${cardErrors.number ? 'border-red-500' : 'border-gray-700'} rounded-lg py-3 pl-10 pr-4 text-white outline-none focus:border-purple-500 font-mono tracking-wider`}
                                                            placeholder="0000 0000 0000 0000"
                                                            maxLength={19} // with spaces
                                                            value={cardDetails.number}
                                                            onChange={e => setCardDetails({ ...cardDetails, number: e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim() })} // Format spacing
                                                        />
                                                    </div>
                                                    {cardErrors.number && <span className="text-red-500 text-xs mt-1">{cardErrors.number}</span>}
                                                </div>

                                                <div className="flex gap-4">
                                                    <div className="flex-1">
                                                        <label className="text-gray-500 text-xs font-bold mb-1 block">Expiry</label>
                                                        <input
                                                            className={`w-full bg-[#111] border ${cardErrors.expiry ? 'border-red-500' : 'border-gray-700'} rounded-lg py-3 px-4 text-white outline-none focus:border-purple-500 font-mono text-center`}
                                                            placeholder="MM/YY"
                                                            maxLength={5}
                                                            value={cardDetails.expiry}
                                                            onChange={e => {
                                                                let v = e.target.value.replace(/\D/g, '');
                                                                if (v.length >= 2) v = v.substring(0, 2) + '/' + v.substring(2, 4);
                                                                setCardDetails({ ...cardDetails, expiry: v });
                                                            }}
                                                        />
                                                        {cardErrors.expiry && <span className="text-red-500 text-xs mt-1">{cardErrors.expiry}</span>}
                                                    </div>
                                                    <div className="flex-1">
                                                        <label className="text-gray-500 text-xs font-bold mb-1 block">CVV</label>
                                                        <div className="relative">
                                                            <Lock className="absolute left-3 top-3.5 text-gray-500" size={16} />
                                                            <input
                                                                type="password"
                                                                className={`w-full bg-[#111] border ${cardErrors.cvv ? 'border-red-500' : 'border-gray-700'} rounded-lg py-3 pl-10 pr-4 text-white outline-none focus:border-purple-500 font-mono text-center`}
                                                                placeholder="123"
                                                                maxLength={4}
                                                                value={cardDetails.cvv}
                                                                onChange={e => setCardDetails({ ...cardDetails, cvv: e.target.value.replace(/\D/g, '') })}
                                                            />
                                                        </div>
                                                        {cardErrors.cvv && <span className="text-red-500 text-xs mt-1">{cardErrors.cvv}</span>}
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="text-gray-500 text-xs font-bold mb-1 block">Cardholder Name</label>
                                                    <input
                                                        className="w-full bg-[#111] border border-gray-700 rounded-lg py-3 px-4 text-white outline-none focus:border-purple-500 uppercase tracking-wide"
                                                        placeholder="NAME ON CARD"
                                                        value={cardDetails.name}
                                                        onChange={e => setCardDetails({ ...cardDetails, name: e.target.value.toUpperCase() })}
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        <div className="w-96 space-y-4">
                                            <button onClick={handleValidatePayment} className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white py-4 rounded-xl text-xl font-bold tracking-wide shadow-lg transition-all active:scale-95">
                                                {paymentMethod === 'cash' ? 'Confirm Cash Received' : (paymentMethod === 'card' ? 'Authorize & Pay' : 'Verify & Continue')}
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    )
                }

                {/* --- PAYMENT SUCCESS MODAL --- */}
                {
                    paymentSuccess && (
                        <div className="fixed inset-0 bg-black/95 z-[60] flex flex-col items-center justify-center animate-fade-in print:hidden">
                            <div className="text-center animate-bounce-short">
                                <div className="w-28 h-28 bg-green-500 text-black rounded-full flex items-center justify-center mx-auto mb-8 shadow-[0_0_50px_rgba(34,197,94,0.5)]">
                                    <Check size={56} strokeWidth={4} />
                                </div>
                                <h2 className="text-5xl font-bold text-white mb-4">Payment Successful!</h2>
                                <p className="text-gray-400 text-2xl">Amount Paid: <span className="text-white font-bold">₹{cartTotal.toFixed(2)}</span></p>
                                <p className="text-gray-500 mt-2">Order #{currentOrder?.order_number}</p>
                            </div>

                            <div className="mt-16 flex flex-wrap gap-6 justify-center">
                                <button onClick={() => handleFinalize('email')} className="flex items-center gap-3 bg-[#1e1e1e] hover:bg-[#333] border border-gray-700 text-white px-8 py-5 rounded-2xl font-bold text-lg transition-all hover:scale-105">
                                    <Mail size={24} className="text-blue-400" /> Email Receipt
                                </button>
                                <button onClick={() => handleFinalize('print')} className="flex items-center gap-3 bg-white text-black hover:bg-gray-200 px-8 py-5 rounded-2xl font-bold text-lg transition-all border border-gray-300 shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:scale-105">
                                    <Printer size={24} /> Print Receipt
                                </button>
                                <button onClick={() => handleFinalize('close')} className="flex items-center gap-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white px-10 py-5 rounded-2xl font-bold text-lg transition-all shadow-lg hover:scale-105">
                                    Start New Order <ChevronRight size={24} />
                                </button>
                            </div>
                        </div>
                    )
                }
            </div >
        </div >
    );
};

export default POSTerminal;
