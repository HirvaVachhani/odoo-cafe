import React, { useState, useEffect } from 'react';
import client from '../api/client';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, ShoppingBag, CreditCard, DollarSign } from 'lucide-react';

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088FE'];

const ReportingAnalytics = () => {
    const [period, setPeriod] = useState('7d');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, [period]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await client.get(`/analytics/dashboard?period=${period}`);
            setData(res.data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    if (loading) return <div className="p-8 text-white flex items-center justify-center h-full">Loading Analytics...</div>;
    if (!data) return <div className="p-8 text-white">Failed to load data.</div>;

    return (
        <div className="p-8 w-full overflow-y-auto h-full text-white animate-fade-in custom-scrollbar">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-bold mb-2">Sales Analytics</h1>
                    <p className="text-gray-400">Detailed overview of your business performance.</p>
                </div>

                {/* Filter */}
                <div className="bg-[#1e1e1e] p-1 rounded-lg border border-gray-700 flex">
                    {['7d', '30d', 'month', 'year'].map(p => (
                        <button
                            key={p}
                            onClick={() => setPeriod(p)}
                            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${period === p ? 'bg-orange-500 text-white' : 'text-gray-400 hover:text-white'}`}
                        >
                            {p === '7d' ? '7 Days' : p === '30d' ? '30 Days' : p.charAt(0).toUpperCase() + p.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <Card title="Total Revenue" value={`₹${data.revenue.toLocaleString()}`} icon={<DollarSign />} color="purple" />
                <Card title="Total Orders" value={data.orders} icon={<ShoppingBag />} color="blue" />
                <Card title="Avg. Order Value" value={`₹${data.avg_value.toFixed(0)}`} icon={<CreditCard />} color="orange" />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                {/* Main Trend */}
                <div className="lg:col-span-2 bg-[#1e1e1e] p-6 rounded-xl border border-gray-700 shadow-lg h-[400px]">
                    <h3 className="font-bold mb-6 flex items-center gap-2 text-lg">
                        <TrendingUp size={20} className="text-purple-400" /> Sales Trend
                    </h3>
                    <ResponsiveContainer width="100%" height="85%">
                        <AreaChart data={data.trend}>
                            <defs>
                                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                            <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} tickFormatter={str => str.slice(5)} tickLine={false} axisLine={false} dy={10} />
                            <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} dx={-10} tickFormatter={val => `₹${val}`} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', borderRadius: '8px', color: '#fff' }}
                                itemStyle={{ color: '#fff' }}
                                formatter={(value) => [`₹${value}`, 'Revenue']}
                                labelFormatter={(label) => `Date: ${label}`}
                            />
                            <Area type="monotone" dataKey="amount" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Payment Split */}
                <div className="bg-[#1e1e1e] p-6 rounded-xl border border-gray-700 shadow-lg h-[400px]">
                    <h3 className="font-bold mb-6 text-center text-lg">Payment Methods</h3>
                    {data.payments.length === 0 ? (
                        <div className="flex items-center justify-center h-[300px] text-gray-500">No Payment Data</div>
                    ) : (
                        <>
                            <ResponsiveContainer width="100%" height="70%">
                                <PieChart>
                                    <Pie data={data.payments} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5}>
                                        {data.payments.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', borderRadius: '8px', color: '#fff' }} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="flex flex-wrap justify-center gap-4 text-xs text-gray-400 mt-4">
                                {data.payments.map((p, i) => (
                                    <div key={i} className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }}></div>
                                        <span>{p.name}</span>
                                        <span className="text-white font-bold">₹{p.value}</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Top Products */}
            <div className="bg-[#1e1e1e] p-6 rounded-xl border border-gray-700 shadow-lg mb-8">
                <h3 className="font-bold mb-6 text-lg">Top Selling Products</h3>
                <div className="space-y-4">
                    {data.products.length === 0 ? (
                        <div className="text-gray-500 text-center py-4">No product sales yet.</div>
                    ) : (
                        data.products.map((p, idx) => (
                            <div key={idx} className="flex justify-between items-center p-4 hover:bg-[#252525] rounded-xl transition-colors border border-transparent hover:border-gray-800">
                                <div className="flex items-center gap-4">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow-lg ${idx < 3 ? 'bg-gradient-to-br from-orange-400 to-orange-600 text-white' : 'bg-gray-800 text-gray-400'}`}>
                                        {idx + 1}
                                    </div>
                                    <span className="font-medium text-gray-200 text-lg">{p.name}</span>
                                </div>
                                <div className="font-bold text-gray-400 bg-gray-800 px-3 py-1 rounded-lg border border-gray-700">{p.value} sold</div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

const Card = ({ title, value, icon, color }) => {
    const colorClasses = {
        purple: { border: 'group-hover:border-purple-500', iconBg: 'bg-purple-500/10', iconText: 'text-purple-400', decoration: 'bg-purple-500/10' },
        blue: { border: 'group-hover:border-blue-500', iconBg: 'bg-blue-500/10', iconText: 'text-blue-400', decoration: 'bg-blue-500/10' },
        orange: { border: 'group-hover:border-orange-500', iconBg: 'bg-orange-500/10', iconText: 'text-orange-400', decoration: 'bg-orange-500/10' }
    };
    const c = colorClasses[color] || colorClasses.purple;

    return (
        <div className={`bg-[#1e1e1e] p-6 rounded-xl border border-gray-700 shadow-lg relative overflow-hidden group transition-all duration-300 ${c.border}`}>
            <div className="relative z-10">
                <div className={`mb-3 p-3 inline-block rounded-xl ${c.iconBg} ${c.iconText}`}>
                    {icon}
                </div>
                <div className="text-gray-400 text-sm font-medium uppercase tracking-wide">{title}</div>
                <div className="text-3xl font-bold text-white mt-1">{value}</div>
            </div>
            <div className={`absolute right-0 top-0 w-32 h-32 rounded-bl-full -mr-8 -mt-8 transition-transform duration-500 group-hover:scale-110 ${c.decoration}`}></div>
        </div>
    );
};

export default ReportingAnalytics;
