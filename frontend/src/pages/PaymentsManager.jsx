import React, { useState, useEffect } from 'react';
import client from '../api/client';
import { CreditCard, Banknote, QrCode, Settings, ChevronRight } from 'lucide-react';

const PaymentsManager = () => {
    const [payments, setPayments] = useState({});
    const [expandedGroups, setExpandedGroups] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPayments();
    }, []);

    const fetchPayments = async () => {
        try {
            const res = await client.get('/orders/');
            const allOrders = res.data;
            let extracted = [];
            allOrders.forEach(o => {
                if (o.payments && o.payments.length > 0) {
                    o.payments.forEach(p => {
                        extracted.push({ ...p, date: o.created_at, order_number: o.order_number });
                    });
                }
            });

            const grouped = extracted.reduce((acc, curr) => {
                const methodRaw = curr.method || 'Unknown';
                const method = methodRaw.charAt(0).toUpperCase() + methodRaw.slice(1);
                if (!acc[method]) acc[method] = { total: 0, items: [] };
                acc[method].total += curr.amount;
                acc[method].items.push(curr);
                return acc;
            }, {});

            setPayments(grouped);
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };

    const toggleGroup = (method) => {
        setExpandedGroups(prev => ({ ...prev, [method]: !prev[method] }));
    };

    const getIcon = (method) => {
        if (method.includes('Card')) return <CreditCard size={18} className="text-blue-400" />;
        if (method.includes('Cash')) return <Banknote size={18} className="text-green-400" />;
        return <QrCode size={18} className="text-purple-400" />;
    };

    return (
        <div className="p-8 animate-fade-in w-full h-full flex flex-col">
            <h1 className="text-2xl font-bold text-white mb-6">Payments</h1>
            <div className="bg-[#1e1e1e] border border-gray-700 rounded-lg overflow-hidden flex flex-col shadow-2xl max-w-5xl">
                <div className="flex text-gray-300 text-sm font-medium border-b border-gray-700 bg-[#2a2a2a] py-2 px-4">
                    <div className="flex-1 pl-8">Payment method</div>
                    <div className="w-32">Date</div>
                    <div className="w-32 text-right">Amount</div>
                </div>
                <div className="overflow-auto custom-scrollbar bg-[#1e1e1e]">
                    {Object.entries(payments).map(([method, data]) => (
                        <div key={method} className="border-b border-gray-700/50">
                            <div onClick={() => toggleGroup(method)} className="flex items-center py-2 px-4 cursor-pointer hover:bg-[#2a2a2a] bg-[#222]">
                                <div className="flex-1 flex items-center gap-2 text-white font-medium">
                                    <ChevronRight size={16} className={`transition-transform ${expandedGroups[method] ? 'rotate-90' : ''}`} />
                                    {getIcon(method)}
                                    <span>{method}</span>
                                </div>
                                <div className="w-32 text-right text-white font-bold">₹{data.total.toFixed(2)}</div>
                            </div>
                            {expandedGroups[method] && (
                                <div className="bg-[#1a1a1a]">
                                    {data.items.map((p, idx) => (
                                        <div key={idx} className="flex py-2 px-4 text-sm pl-12 border-b border-gray-800/50 text-gray-400">
                                            <div className="flex-1">{p.order_number}</div>
                                            <div className="w-32">{new Date(p.date).toLocaleDateString()}</div>
                                            <div className="w-32 text-right">₹{p.amount.toFixed(2)}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                    {!loading && Object.keys(payments).length === 0 && <div className="p-8 text-center text-gray-500">No payments found</div>}
                </div>
            </div>
        </div>
    );
};
export default PaymentsManager;
