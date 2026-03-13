import React, { useState, useEffect } from 'react';
import {
    Search,
    Plus,
    Grid,
    List,
    Filter,
    MapPin,
    Phone,
    Mail,
    Edit2,
    Trash2,
    X,
    Save
} from 'lucide-react';
import client from '../api/client';

const CustomerManager = () => {
    const [viewMode, setViewMode] = useState('list'); // 'list' or 'grid'
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        street1: '',
        street2: '',
        city: '',
        state: '',
        country: 'India',
        zip: ''
    });
    const [editingId, setEditingId] = useState(null);

    // Mock Indian States for Dropdown
    const indianStates = [
        "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
        "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
        "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
        "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
        "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
        "Delhi", "Jammu and Kashmir", "Ladakh", "Puducherry"
    ];

    useEffect(() => {
        fetchCustomers();
    }, []);

    const fetchCustomers = async () => {
        try {
            setLoading(true);
            const res = await client.get('/customers/');
            setCustomers(res.data);
        } catch (e) {
            console.error(e);
            // Mock data if backend fails/not implemented yet
            if (customers.length === 0) {
                setCustomers([
                    { id: 1, name: 'Eric', email: 'eric@odoo.com', phone: '+91 9898989898', total_sales: 2000, city: 'Gandhinagar', state: 'Gujarat' },
                    { id: 2, name: 'Jeric', email: 'jeric@odoo.com', phone: '+91 9898989898', total_sales: 2000, city: 'Mumbai', state: 'Maharashtra' }
                ]);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await client.put(`/customers/${editingId}`, formData);
            } else {
                await client.post('/customers/', formData);
            }
            setShowForm(false);
            setEditingId(null);
            resetForm();
            fetchCustomers();
        } catch (e) {
            console.error("Save failed", e);
            let msg = "Failed to save customer.";
            if (e.response && e.response.data && e.response.data.detail) {
                msg = JSON.stringify(e.response.data.detail);
            } else if (e.message) {
                msg = e.message;
            }
            alert(`Error Detail: ${msg}`);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this customer?')) return;
        try {
            await client.delete(`/customers/${id}`);
            fetchCustomers();
        } catch (e) { console.error(e); }
    };

    const startEdit = (customer) => {
        setFormData(customer);
        setEditingId(customer.id);
        setShowForm(true);
    };

    const resetForm = () => {
        setFormData({
            name: '', email: '', phone: '', street1: '', street2: '',
            city: '', state: '', country: 'India', zip: ''
        });
        setEditingId(null);
    };

    const filteredCustomers = customers.filter(c =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.phone.includes(searchQuery)
    );

    return (
        <div className="flex flex-col h-full bg-[#121212] text-gray-200 animate-fade-in p-6">
            {/* Toolbar */}
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4 bg-[#1e1e1e] p-2 rounded-lg border border-gray-700 w-96">
                    <Search size={20} className="text-gray-500" />
                    <input
                        type="text"
                        placeholder="Search Customer..."
                        className="bg-transparent outline-none w-full text-sm"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                <div className="flex items-center gap-4">
                    <div className="bg-[#1e1e1e] rounded-lg border border-gray-700 p-1 flex">
                        <button
                            onClick={() => setViewMode('list')}
                            className={`p-2 rounded ${viewMode === 'list' ? 'bg-[#2a2a2a] text-white' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            <List size={20} />
                        </button>
                        <button
                            onClick={() => setViewMode('grid')}
                            className={`p-2 rounded ${viewMode === 'grid' ? 'bg-[#2a2a2a] text-white' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            <Grid size={20} />
                        </button>
                    </div>

                    <button
                        onClick={() => { resetForm(); setShowForm(true); }}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition shadow-lg shadow-purple-900/20"
                    >
                        <Plus size={18} /> New Customer
                    </button>
                </div>
            </div>

            {/* List View */}
            {viewMode === 'list' && (
                <div className="bg-[#1e1e1e] border border-gray-700 rounded-lg overflow-hidden flex-1 flex flex-col shadow-xl">
                    <div className="grid grid-cols-12 bg-[#252525] p-3 text-sm font-medium text-gray-400 border-b border-gray-700">
                        <div className="col-span-4 pl-4">Name</div>
                        <div className="col-span-4">Contact</div>
                        <div className="col-span-2">Location</div>
                        <div className="col-span-2 text-right pr-4">Total Sales</div>
                    </div>

                    <div className="overflow-auto flex-1 custom-scrollbar">
                        {loading ? <div className="p-8 text-center text-gray-500">Loading...</div> :
                            filteredCustomers.map((c) => (
                                <div key={c.id} className="grid grid-cols-12 p-3 text-sm border-b border-gray-800 hover:bg-[#2a2a2a] transition-colors items-center group">
                                    <div className="col-span-4 pl-4 font-medium text-white flex flex-col">
                                        <span>{c.name}</span>
                                        <span className="text-xs text-gray-500 mt-1">ID: #{c.id}</span>
                                    </div>
                                    <div className="col-span-4 text-gray-300 space-y-1">
                                        <div className="flex items-center gap-2">
                                            <Mail size={14} className="text-gray-500" /> {c.email}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Phone size={14} className="text-gray-500" /> {c.phone}
                                        </div>
                                    </div>
                                    <div className="col-span-2 text-gray-400 flex items-center gap-2">
                                        {c.city && <><MapPin size={14} /> {c.city}</>}
                                    </div>
                                    <div className="col-span-2 text-right pr-4 font-bold text-green-400 flex items-center justify-end gap-3">
                                        <span>₹{c.total_sales || 0}</span>
                                        <div className="opacity-0 group-hover:opacity-100 flex gap-2 transition-opacity">
                                            <button onClick={() => startEdit(c)} className="p-1 hover:bg-gray-700 rounded text-blue-400"><Edit2 size={16} /></button>
                                            <button onClick={() => handleDelete(c.id)} className="p-1 hover:bg-gray-700 rounded text-red-400"><Trash2 size={16} /></button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                    </div>
                </div>
            )}

            {/* Grid View */}
            {viewMode === 'grid' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 overflow-auto pb-4 custom-scrollbar flex-1">
                    {filteredCustomers.map((c) => (
                        <div key={c.id} className="bg-[#1e1e1e] border border-gray-700 rounded-lg p-5 hover:border-purple-500/50 transition-colors shadow-lg relative group">
                            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                                <button onClick={() => startEdit(c)} className="p-1 hover:bg-gray-700 rounded text-blue-400"><Edit2 size={16} /></button>
                                <button onClick={() => handleDelete(c.id)} className="p-1 hover:bg-gray-700 rounded text-red-400"><Trash2 size={16} /></button>
                            </div>

                            <div className="w-12 h-12 bg-purple-900/30 rounded-full flex items-center justify-center text-purple-400 font-bold text-xl mb-4 border border-purple-500/20">
                                {c.name.charAt(0)}
                            </div>

                            <h3 className="font-bold text-lg text-white mb-2">{c.name}</h3>

                            <div className="space-y-2 text-sm text-gray-400 mb-4">
                                <div className="flex items-center gap-2">
                                    <Mail size={14} className="text-gray-600" /> {c.email}
                                </div>
                                <div className="flex items-center gap-2">
                                    <Phone size={14} className="text-gray-600" /> {c.phone}
                                </div>
                                <div className="flex items-center gap-2">
                                    <MapPin size={14} className="text-gray-600" /> {c.city}, {c.state}
                                </div>
                            </div>

                            <div className="border-t border-gray-700 pt-4 flex justify-between items-center">
                                <span className="text-gray-500 text-xs uppercase tracking-wider">Total Sales</span>
                                <span className="font-bold text-green-400">₹{c.total_sales || 0}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal Form */}
            {showForm && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-[#1e1e1e] w-full max-w-2xl rounded-lg border border-gray-700 shadow-2xl overflow-hidden">
                        <div className="bg-[#252525] px-6 py-4 border-b border-gray-700 flex justify-between items-center">
                            <h3 className="text-white font-bold text-lg">{editingId ? 'Edit Customer' : 'Add New Customer'}</h3>
                            <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-white"><X size={24} /></button>
                        </div>

                        <form onSubmit={handleSave} className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-gray-400 text-sm mb-1">Name</label>
                                    <input required className="w-full bg-[#2a2a2a] border border-gray-600 rounded px-3 py-2 text-white focus:border-purple-500 outline-none"
                                        value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Eric Smith" />
                                </div>
                                <div>
                                    <label className="block text-gray-400 text-sm mb-1">Phone</label>
                                    <input required className="w-full bg-[#2a2a2a] border border-gray-600 rounded px-3 py-2 text-white focus:border-purple-500 outline-none"
                                        value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} placeholder="+91..." />
                                </div>
                            </div>

                            <div>
                                <label className="block text-gray-400 text-sm mb-1">Email</label>
                                <input required type="email" className="w-full bg-[#2a2a2a] border border-gray-600 rounded px-3 py-2 text-white focus:border-purple-500 outline-none"
                                    value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} placeholder="name@example.com" />
                            </div>

                            <div className="border-t border-gray-700 pt-4 mt-2">
                                <h4 className="text-gray-300 font-medium mb-3 flex items-center gap-2"><MapPin size={16} /> Address Details</h4>
                                <div className="space-y-3">
                                    <input className="w-full bg-[#2a2a2a] border border-gray-600 rounded px-3 py-2 text-white focus:border-purple-500 outline-none"
                                        value={formData.street1} onChange={e => setFormData({ ...formData, street1: e.target.value })} placeholder="Street 1" />
                                    <input className="w-full bg-[#2a2a2a] border border-gray-600 rounded px-3 py-2 text-white focus:border-purple-500 outline-none"
                                        value={formData.street2} onChange={e => setFormData({ ...formData, street2: e.target.value })} placeholder="Street 2 (Optional)" />

                                    <div className="grid grid-cols-3 gap-3">
                                        <input className="w-full bg-[#2a2a2a] border border-gray-600 rounded px-3 py-2 text-white focus:border-purple-500 outline-none"
                                            value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} placeholder="City" />

                                        <input
                                            list="states-list"
                                            className="w-full bg-[#2a2a2a] border border-gray-600 rounded px-3 py-2 text-white focus:border-purple-500 outline-none"
                                            value={formData.state}
                                            onChange={e => setFormData({ ...formData, state: e.target.value })}
                                            placeholder="Search State..."
                                        />
                                        <datalist id="states-list">
                                            {indianStates.map(st => <option key={st} value={st}>{st}</option>)}
                                        </datalist>

                                        <input className="w-full bg-[#2a2a2a] border border-gray-600 rounded px-3 py-2 text-white focus:border-purple-500 outline-none"
                                            value={formData.zip} onChange={e => setFormData({ ...formData, zip: e.target.value })} placeholder="ZIP Code" />
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-700">
                                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-gray-400 hover:text-white">Cancel</button>
                                <button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded font-medium flex items-center gap-2">
                                    <Save size={18} /> Save Customer
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CustomerManager;
