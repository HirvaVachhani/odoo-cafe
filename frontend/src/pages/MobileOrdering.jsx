import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import client from '../api/client';
import { ShoppingBag, Search, Plus, Minus, X, CheckCircle, Clock, ChefHat, Utensils } from 'lucide-react';

const MobileOrdering = () => {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');

    // Data State
    const [sessionData, setSessionData] = useState(null);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    // UI State
    const [view, setView] = useState('loading'); // loading, splash, menu, cart, success, status
    const [activeCategory, setActiveCategory] = useState("All");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedProduct, setSelectedProduct] = useState(null); // For popup

    // Cart State
    const [cart, setCart] = useState([]);
    const [placedOrder, setPlacedOrder] = useState(null);

    // Status Polling
    useEffect(() => {
        let interval;
        if (view === 'status' && placedOrder) {
            interval = setInterval(async () => {
                try {
                    const res = await client.get(`/mobile/order/${placedOrder.id}`);
                    setPlacedOrder(res.data);
                } catch (e) { console.error(e); }
            }, 5000);
        }
        return () => clearInterval(interval);
    }, [view, placedOrder]);

    // Initial Load
    useEffect(() => {
        if (!token) return;

        const load = async () => {
            try {
                // 1. Validate Token
                const sessionRes = await client.get(`/mobile/token/${token}`);
                setSessionData(sessionRes.data);

                // 2. Load Menu
                const [prodRes, catRes] = await Promise.all([
                    client.get('/products'),
                    client.get('/categories')
                ]);
                setProducts(prodRes.data);
                setCategories(catRes.data);

                setView('splash');
            } catch (e) {
                console.error(e);
                setView('error');
            }
        };
        load();
    }, [token]);

    const addToCart = (product, quantity, variant = null, notes = '') => {
        const item = {
            uniqueId: Date.now(), // simple unique id for UI
            product,
            quantity,
            variant,
            notes
        };
        setCart([...cart, item]);
        setSelectedProduct(null);
    };

    const removeFromCart = (uniqueId) => {
        setCart(cart.filter(i => i.uniqueId !== uniqueId));
    };

    const submitOrder = async () => {
        try {
            const items = cart.map(item => ({
                product_id: item.product.id,
                quantity: item.quantity,
                variant_id: item.variant?.id
            }));

            const res = await client.post('/mobile/order', {
                token,
                items
            });

            setPlacedOrder(res.data);
            setCart([]);
            setView('success');
        } catch (e) {
            alert("Failed to place order. Store might be closed.");
        }
    };

    // Render Helpers
    if (view === 'loading') return <div className="min-h-screen bg-black text-white flex items-center justify-center">Loading...</div>;
    if (view === 'error') return <div className="min-h-screen bg-black text-white p-8 text-center"><h1 className="text-xl text-red-500">Invalid QR Code</h1></div>;

    const { config, table } = sessionData;
    const bgStyle = {
        backgroundColor: config.bg_color || '#121212',
        backgroundImage: config.bg_images && config.bg_images.length > 0 ? `url(http://localhost:8000${config.bg_images[0]})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
    };

    // --- VIEW: SPLASH ---
    if (view === 'splash') {
        return (
            <div style={bgStyle} className="min-h-screen relative flex flex-col items-center justify-center p-8">
                {config.bg_images && <div className="absolute inset-0 bg-black/50 z-0"></div>}
                <div className="relative z-10 text-center animate-fade-in">
                    <h1 className="text-4xl font-bold text-white mb-2 drop-shadow-lg">Odoo Cafe</h1>
                    <p className="text-xl text-gray-200 mb-8 drop-shadow">Table {table.number}</p>

                    {config.self_ordering_enabled ? (
                        <button
                            onClick={() => setView('menu')}
                            className="bg-purple-600 hover:bg-purple-700 text-white px-10 py-4 rounded-full text-xl font-bold shadow-xl shadow-purple-900/50 transition-transform active:scale-95"
                        >
                            Order Here
                        </button>
                    ) : (
                        <div className="bg-black/60 p-6 rounded-xl backdrop-blur-md border border-white/10">
                            <p className="text-gray-300">Please browse the menu.</p>
                            <button onClick={() => setView('menu')} className="mt-4 text-purple-400 underline">View Menu</button>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // --- VIEW: MENU ---
    if (view === 'menu') {
        const filteredProducts = products.filter(p => {
            const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
            const matchCat = activeCategory === "All" || p.category === activeCategory;
            return matchSearch && matchCat;
        });

        const cartTotal = cart.reduce((sum, item) => {
            let price = item.product.price;
            if (item.variant) price += item.variant.extra_price;
            return sum + (price * item.quantity);
        }, 0);

        return (
            <div className="min-h-screen bg-[#121212] flex flex-col pb-24">
                {/* Header */}
                <div className="sticky top-0 bg-[#1e1e1e] p-4 shadow-lg z-20">
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 text-gray-500" size={18} />
                        <input
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            placeholder="Search food..."
                            className="w-full bg-[#2a2a2a] text-white pl-10 pr-4 py-2 rounded-lg outline-none focus:ring-2 focus:ring-purple-600"
                        />
                    </div>
                    {/* Categories */}
                    <div className="flex gap-2 overflow-x-auto mt-4 pb-2 no-scrollbar">
                        {['All', ...categories.map(c => c.name)].map(cat => (
                            <button
                                key={cat}
                                onClick={() => setActiveCategory(cat)}
                                className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${activeCategory === cat ? 'bg-purple-600 text-white' : 'bg-[#2a2a2a] text-gray-400'}`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Grid */}
                <div className="p-4 grid grid-cols-2 gap-4">
                    {filteredProducts.map(p => (
                        <div key={p.id} className="bg-[#1e1e1e] rounded-xl overflow-hidden shadow-lg border border-gray-800" onClick={() => setSelectedProduct(p)}>
                            <div className="h-32 bg-gray-700 relative">
                                {p.image_url ? (
                                    <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-gray-500"><Utensils /></div>
                                )}
                            </div>
                            <div className="p-3">
                                <h3 className="font-bold text-white text-sm line-clamp-1">{p.name}</h3>
                                <div className="flex justify-between items-center mt-2">
                                    <span className="text-purple-400 font-bold">₹{p.price}</span>
                                    <button className="bg-purple-600 p-1.5 rounded-full text-white">
                                        <Plus size={14} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Floating Cart Bar */}
                {cart.length > 0 && (
                    <div className="fixed bottom-4 left-4 right-4 bg-purple-600 text-white p-4 rounded-xl shadow-2xl flex justify-between items-center z-30 cursor-pointer" onClick={() => setView('cart')}>
                        <div className="flex items-center gap-3">
                            <div className="bg-white/20 px-3 py-1 rounded-lg font-bold">{cart.length}</div>
                            <span>View Cart</span>
                        </div>
                        <span className="font-bold text-lg">₹{cartTotal.toFixed(2)}</span>
                    </div>
                )}

                {/* Product Popup */}
                {selectedProduct && <ProductPopup product={selectedProduct} onClose={() => setSelectedProduct(null)} onAdd={addToCart} />}
            </div>
        );
    } // End Menu

    // --- VIEW: CART ---
    if (view === 'cart') {
        const cartTotal = cart.reduce((sum, item) => {
            let price = item.product.price;
            if (item.variant) price += item.variant.extra_price;
            return sum + (price * item.quantity);
        }, 0);

        return (
            <div className="min-h-screen bg-[#121212] flex flex-col">
                <div className="p-4 flex items-center gap-4 bg-[#1e1e1e] border-b border-gray-800">
                    <button onClick={() => setView('menu')} className="p-2 bg-[#2a2a2a] rounded-lg text-white"><X size={20} /></button>
                    <h2 className="text-xl font-bold text-white">Your Cart</h2>
                </div>

                <div className="flex-1 p-4 overflow-y-auto space-y-4">
                    {cart.map((item, idx) => (
                        <div key={item.uniqueId} className="bg-[#1e1e1e] p-4 rounded-xl flex justify-between items-center border border-gray-800">
                            <div className="flex gap-4">
                                <div className="w-12 h-12 bg-gray-700 rounded-lg overflow-hidden">
                                    {item.product.image_url && <img src={item.product.image_url} className="w-full h-full object-cover" />}
                                </div>
                                <div>
                                    <h3 className="text-white font-bold">{item.product.name}</h3>
                                    {item.variant && <span className="text-xs text-gray-400 block">{item.variant.name} (+₹{item.variant.extra_price})</span>}
                                    <span className="text-purple-400 font-bold">₹{(item.product.price + (item.variant?.extra_price || 0)) * item.quantity}</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-gray-300">x{item.quantity}</span>
                                <button onClick={() => removeFromCart(item.uniqueId)} className="text-red-400"><X size={16} /></button>
                            </div>
                        </div>
                    ))}
                    {cart.length === 0 && <div className="text-center text-gray-500 py-10">Cart is empty</div>}
                </div>

                <div className="p-4 bg-[#1e1e1e] border-t border-gray-800">
                    <div className="flex justify-between text-gray-300 mb-2">
                        <span>Total</span>
                        <span className="text-white font-bold text-xl">₹{cartTotal.toFixed(2)}</span>
                    </div>
                    {config.self_ordering_enabled ? (
                        <button
                            onClick={submitOrder}
                            disabled={cart.length === 0}
                            className={`w-full py-4 rounded-xl font-bold text-lg mt-2 ${cart.length === 0 ? 'bg-gray-700 text-gray-500' : 'bg-purple-600 text-white shadow-lg shadow-purple-900/40'}`}
                        >
                            Confirm Order
                        </button>
                    ) : (
                        <p className="text-center text-red-400 text-sm">Self-ordering disabled for this table</p>
                    )}
                </div>
            </div>
        );
    }

    // --- VIEW: SUCCESS ---
    if (view === 'success' && placedOrder) {
        return (
            <div className="min-h-screen bg-[#121212] flex flex-col items-center justify-center p-8 text-center animate-fade-in">
                <CheckCircle size={80} className="text-green-500 mb-6" />
                <h1 className="text-3xl font-bold text-white mb-2">Order Confirmed!</h1>
                <p className="text-gray-400 mb-8">Order #{placedOrder.order_number}</p>
                <div className="text-2xl font-bold text-white mb-8">₹{placedOrder.total || 0}</div>

                <button
                    onClick={() => setView('status')}
                    className="bg-gray-800 hover:bg-gray-700 text-white px-8 py-3 rounded-full font-bold border border-gray-600"
                >
                    Track My Order
                </button>
            </div>
        );
    }

    // --- VIEW: STATUS ---
    if (view === 'status' && placedOrder) {
        return (
            <div className="min-h-screen bg-[#121212] p-6">
                <h1 className="text-2xl font-bold text-white mb-6">Order Status</h1>
                <div className="bg-[#1e1e1e] rounded-xl p-6 border border-gray-800 mb-6">
                    <div className="flex justify-between mb-4">
                        <span className="text-gray-400">Order #</span>
                        <span className="text-white font-mono">{placedOrder.id}</span>
                    </div>
                    <div className="flex justify-between mb-4">
                        <span className="text-gray-400">Total</span>
                        <span className="text-white font-bold">₹{placedOrder.total}</span>
                    </div>
                </div>

                <div className="space-y-4">
                    {placedOrder.items.map((item, idx) => {
                        let statusColor = "bg-gray-700";
                        let statusText = "Pending";
                        if (item.state === 'to_cook') { statusColor = "bg-pink-600"; statusText = "To Cook"; }
                        if (item.state === 'preparing') { statusColor = "bg-blue-600"; statusText = "Preparing"; }
                        if (item.state === 'ready') { statusColor = "bg-green-600"; statusText = "Ready"; }
                        if (item.state === 'served') { statusColor = "bg-purple-600"; statusText = "Served"; }

                        return (
                            <div key={idx} className="bg-[#2a2a2a] p-4 rounded-lg flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                    <div className={`w-2 h-12 rounded-full ${statusColor}`}></div>
                                    <div>
                                        <h4 className="text-white font-bold">{item.name}</h4>
                                        <span className="text-xs text-gray-400">x{item.quantity}</span>
                                    </div>
                                </div>
                                <span className={`text-xs px-2 py-1 rounded ${statusColor} text-white`}>{statusText}</span>
                            </div>
                        )
                    })}
                </div>

                <button onClick={() => setView('menu')} className="mt-8 w-full py-3 bg-gray-800 text-white rounded-lg">Place Another Order</button>
            </div>
        );
    }

    return null;
};

// Sub-component: Product Popup
const ProductPopup = ({ product, onClose, onAdd }) => {
    const [qty, setQty] = useState(1);
    const [selectedVariant, setSelectedVariant] = useState(null);

    // Parse variants if any (assuming passed in product object or fetched needed)
    // For now assuming product has variants array if standard schema
    // In backend response, variants are included.

    const handleAdd = () => {
        onAdd(product, qty, selectedVariant);
    };

    const basePrice = product.price + (selectedVariant?.extra_price || 0);

    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pointer-events-none">
            <div className="absolute inset-0 bg-black/80 pointer-events-auto" onClick={onClose}></div>
            <div className="bg-[#1e1e1e] w-full max-w-md rounded-t-2xl sm:rounded-2xl p-6 pointer-events-auto animate-fade-in-up">
                <div className="flex justify-between items-start mb-4">
                    <h2 className="text-2xl font-bold text-white">{product.name}</h2>
                    <button onClick={onClose} className="bg-gray-700 p-1 rounded-full text-white"><X size={20} /></button>
                </div>

                <p className="text-gray-400 text-sm mb-6">{product.description || "No description available."}</p>

                {product.variants && product.variants.length > 0 && (
                    <div className="mb-6">
                        <label className="block text-gray-400 text-sm font-bold mb-2">Options</label>
                        <div className="flex flex-wrap gap-2">
                            {product.variants.map(v => (
                                <button
                                    key={v.id}
                                    onClick={() => setSelectedVariant(v)}
                                    className={`px-4 py-2 rounded-lg border ${selectedVariant?.id === v.id ? 'border-purple-500 bg-purple-500/20 text-white' : 'border-gray-600 text-gray-400'}`}
                                >
                                    {v.name} (+₹{v.extra_price})
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4 bg-[#2a2a2a] rounded-lg p-1">
                        <button onClick={() => setQty(Math.max(1, qty - 1))} className="p-2 text-white hover:bg-gray-700 rounded"><Minus size={18} /></button>
                        <span className="text-white font-bold w-4 text-center">{qty}</span>
                        <button onClick={() => setQty(qty + 1)} className="p-2 text-white hover:bg-gray-700 rounded"><Plus size={18} /></button>
                    </div>
                    <div className="text-2xl font-bold text-purple-400">₹{(basePrice * qty).toFixed(2)}</div>
                </div>

                <button onClick={handleAdd} className="w-full bg-purple-600 hover:bg-purple-700 text-white py-4 rounded-xl font-bold text-lg shadow-lg">
                    Add to Order
                </button>
            </div>
        </div>
    );
};

export default MobileOrdering;
