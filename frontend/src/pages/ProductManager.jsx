import React, { useState, useEffect } from 'react';
import {
    Search, Plus, Filter, Trash2, Archive,
    MoreHorizontal, Check, X, ChevronDown,
    Box, Tag, DollarSign, Percent, Scale, Layers, Edit
} from 'lucide-react';
import client from '../api/client';

const ProductManager = () => {
    const [viewMode, setViewMode] = useState('list'); // 'list' or 'form'
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedIds, setSelectedIds] = useState([]);
    const [activeTab, setActiveTab] = useState('general'); // 'general' or 'variant'
    const [editingId, setEditingId] = useState(null);

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        category: '', // Will default to first available
        description: '',
        price: '',
        tax_rate: 5,
        uom: 'Unit',
        image_url: '',
        variants: []
    });

    // Temp Variant State for input row
    const [newVariant, setNewVariant] = useState({
        attribute_name: 'Pack',
        attribute_value: '',
        uom: 'Unit',
        extra_price: 0
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [pRes, cRes] = await Promise.all([
                client.get('/products/'),
                client.get('/categories/')
            ]);
            setProducts(pRes.data);
            setCategories(cRes.data);

            // Set default category if creating new
            if (cRes.data.length > 0 && !formData.category) {
                setFormData(prev => ({ ...prev, category: cRes.data[0].name }));
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleSelect = (id) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(i => i !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handleSelectAll = () => {
        if (selectedIds.length === products.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(products.map(p => p.id));
        }
    };

    const handleSave = async () => {
        try {
            const payload = {
                ...formData,
                price: parseFloat(formData.price),
                tax_rate: parseFloat(formData.tax_rate),
                variants: formData.variants.map(v => ({
                    name: `${v.attribute_name}: ${v.attribute_value}`, // Auto-gen name
                    attribute_name: v.attribute_name,
                    attribute_value: v.attribute_value,
                    uom: v.uom,
                    extra_price: parseFloat(v.extra_price)
                }))
            };

            if (editingId) {
                await client.put(`/products/${editingId}`, payload);
            } else {
                await client.post('/products/', payload);
            }
            fetchData(); // Refresh all
            setViewMode('list');
            resetForm();
        } catch (e) {
            console.error("Save failed", e);
            alert("Failed to save product.");
        }
    };

    const handleEdit = (product) => {
        setEditingId(product.id);
        setFormData({
            name: product.name,
            category: product.category,
            description: product.description || '',
            price: product.price,
            tax_rate: product.tax_rate || 5,
            uom: product.uom || 'Unit',
            image_url: product.image_url || '',
            variants: product.variants ? product.variants.map(v => ({
                name: v.name,
                attribute_name: v.attribute_name || 'Pack',
                attribute_value: v.attribute_value || '',
                uom: v.uom || 'Unit',
                extra_price: v.extra_price || 0
            })) : []
        });
        setViewMode('form');
    };

    const addVariant = () => {
        if (!newVariant.attribute_value) return;
        setFormData({
            ...formData,
            variants: [...formData.variants, { ...newVariant }]
        });
        setNewVariant({ ...newVariant, attribute_value: '', extra_price: 0 });
    };

    const removeVariant = (index) => {
        const newVars = [...formData.variants];
        newVars.splice(index, 1);
        setFormData({ ...formData, variants: newVars });
    };

    const resetForm = () => {
        setEditingId(null);
        const defaultCat = categories.length > 0 ? categories[0].name : '';
        setFormData({
            name: '', category: defaultCat, description: '', price: '',
            tax_rate: 5, uom: 'Unit', image_url: '', variants: []
        });
        setActiveTab('general');
    };

    // Render Helpers
    const getCategoryStyle = (catName) => {
        const cat = categories.find(c => c.name === catName);
        if (!cat || !cat.color) return 'bg-gray-800 text-gray-400 border-gray-700';

        // Determine text color based on bg
        const isLight = ['yellow', 'cyan', 'lime', 'amber', 'orange', 'green'].some(c => cat.color.includes(c));
        return `${cat.color} ${isLight ? 'text-black' : 'text-white'} border-transparent shadow-sm`;
    };

    return (
        <div className="flex flex-col h-full bg-[#121212] text-gray-200 animate-fade-in p-6">

            {/* Header / Toolbar */}
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-white mb-1">Products</h1>
                    <div className="flex gap-2 text-sm">
                        <span className={`cursor-pointer ${viewMode === 'list' ? 'text-purple-400 font-bold' : 'text-gray-500'}`} onClick={() => { setViewMode('list'); resetForm(); }}>Products</span>
                        {viewMode === 'form' && <span className="text-gray-500">/ {editingId ? 'Edit' : 'New'}</span>}
                    </div>
                </div>

                <div className="flex gap-3">
                    {viewMode === 'list' ? (
                        <button
                            onClick={() => { resetForm(); setViewMode('form'); }}
                            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg shadow-purple-900/20"
                        >
                            <Plus size={18} /> New
                        </button>
                    ) : (
                        <button
                            onClick={handleSave}
                            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg flex items-center gap-2 shadow-lg shadow-purple-900/20"
                        >
                            <Check size={18} /> {editingId ? 'Update Product' : 'Save Product'}
                        </button>
                    )}
                </div>
            </div>

            {/* LIST VIEW */}
            {viewMode === 'list' && (
                <div className="bg-[#1e1e1e] border border-gray-700 rounded-lg overflow-hidden shadow-xl flex flex-col flex-1">
                    {/* Action Bar (when selected) */}
                    {selectedIds.length > 0 && (
                        <div className="bg-[#2a2a2a] border-b border-gray-700 p-2 px-4 flex items-center gap-4 animate-fade-in">
                            <span className="bg-purple-600/20 text-purple-300 px-2 py-1 rounded text-xs font-bold border border-purple-500/30">
                                {selectedIds.length} Selected
                            </span>
                            <div className="h-6 w-px bg-gray-600"></div>
                            <button className="flex items-center gap-2 text-sm text-gray-300 hover:text-white transition-colors">
                                <Archive size={16} /> Archive
                            </button>
                            <button className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 transition-colors">
                                <Trash2 size={16} /> Delete
                            </button>
                        </div>
                    )}

                    {/* Table Header */}
                    <div className="grid grid-cols-12 bg-[#252525] p-3 text-sm font-medium text-gray-400 border-b border-gray-700">
                        <div className="col-span-1 pl-4">
                            <input type="checkbox" checked={selectedIds.length === products.length && products.length > 0} onChange={handleSelectAll} className="rounded bg-gray-700 border-gray-600" />
                        </div>
                        <div className="col-span-1">Img</div>
                        <div className="col-span-3">Product Name</div>
                        <div className="col-span-2">Sale Price</div>
                        <div className="col-span-1">Tax</div>
                        <div className="col-span-2">UOM</div>
                        <div className="col-span-2">Category</div>
                    </div>

                    {/* Table Body */}
                    <div className="overflow-auto flex-1 custom-scrollbar">
                        {products.map(p => (
                            <div key={p.id} className={`grid grid-cols-12 p-3 text-sm border-b border-gray-800 hover:bg-[#2a2a2a] transition-colors items-center group relative ${selectedIds.includes(p.id) ? 'bg-[#2a2a2a]' : ''}`}>
                                <div className="col-span-1 pl-4">
                                    <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => handleSelect(p.id)} className="rounded bg-gray-700 border-gray-600" />
                                </div>
                                <div className="col-span-1">
                                    <div className="w-10 h-10 bg-gray-700 rounded overflow-hidden">
                                        {p.image_url && <img src={p.image_url} className="w-full h-full object-cover" />}
                                    </div>
                                </div>
                                <div className="col-span-3 font-medium text-white">{p.name}</div>
                                <div className="col-span-2 text-gray-300">₹{p.price}</div>
                                <div className="col-span-1 text-gray-400">{p.tax_rate}%</div>
                                <div className="col-span-2 text-gray-400">{p.uom}</div>
                                <div className="col-span-2">
                                    <span className={`px-2 py-0.5 rounded text-xs border ${getCategoryStyle(p.category)}`}>
                                        {p.category}
                                    </span>
                                </div>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleEdit(p); }}
                                        className="p-2 bg-gray-700 text-purple-400 rounded-lg hover:bg-gray-600 hover:text-white transition-colors"
                                    >
                                        <Edit size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {products.length === 0 && !loading && (
                            <div className="p-12 text-center text-gray-500 italic">No products found. Create one!</div>
                        )}
                    </div>
                </div>
            )}

            {/* FORM VIEW */}
            {viewMode === 'form' && (
                <div className="flex flex-col flex-1 max-w-4xl">
                    <div className="mb-6">
                        <label className="text-gray-500 text-xs uppercase tracking-wider font-bold mb-1 block">Product Name</label>
                        <input
                            className="bg-transparent text-3xl font-bold text-white placeholder-gray-600 outline-none w-full border-b border-gray-700 focus:border-purple-500 transition-colors pb-2"
                            placeholder="e.g. Eric Smith Burger"
                            value={formData.name}
                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>

                    {/* Tabs */}
                    <div className="flex gap-6 border-b border-gray-700 mb-6">
                        <button
                            className={`pb-2 text-sm font-medium transition-colors relative ${activeTab === 'general' ? 'text-purple-400' : 'text-gray-500 hover:text-gray-300'}`}
                            onClick={() => setActiveTab('general')}
                        >
                            General Info
                            {activeTab === 'general' && <div className="absolute bottom-[-1px] left-0 w-full h-0.5 bg-purple-500"></div>}
                        </button>
                        <button
                            className={`pb-2 text-sm font-medium transition-colors relative ${activeTab === 'variant' ? 'text-purple-400' : 'text-gray-500 hover:text-gray-300'}`}
                            onClick={() => setActiveTab('variant')}
                        >
                            Variant
                            {activeTab === 'variant' && <div className="absolute bottom-[-1px] left-0 w-full h-0.5 bg-purple-500"></div>}
                        </button>
                    </div>

                    {/* General Info Tab */}
                    {activeTab === 'general' && (
                        <div className="grid grid-cols-2 gap-8 animate-fade-in">
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-gray-400 text-sm mb-2">Category</label>
                                    <div className="flex gap-2 flex-wrap">
                                        {categories.map(cat => (
                                            <button
                                                key={cat.id}
                                                onClick={() => setFormData({ ...formData, category: cat.name })}
                                                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${formData.category === cat.name ? getCategoryStyle(cat.name) : 'bg-[#1a1a1a] border-gray-700 text-gray-500'}`}
                                            >
                                                {cat.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-gray-400 text-sm mb-2">Product Description</label>
                                    <textarea
                                        className="w-full bg-[#1e1e1e] border border-gray-700 rounded p-3 text-sm text-white focus:border-purple-500 outline-none h-24 resize-none"
                                        placeholder="e.g. Burger with cheese and extra sauce..."
                                        value={formData.description}
                                        onChange={e => setFormData({ ...formData, description: e.target.value })}
                                    />

                                </div>

                                <div>
                                    <label className="block text-gray-400 text-sm mb-2">Image URL</label>
                                    <input
                                        className="w-full bg-[#1e1e1e] border border-gray-700 rounded p-3 text-sm text-white focus:border-purple-500 outline-none"
                                        placeholder="https://..."
                                        value={formData.image_url}
                                        onChange={e => setFormData({ ...formData, image_url: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="space-y-6 bg-[#1a1a1a] p-6 rounded-lg border border-gray-800">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-gray-400 text-sm mb-2">Sale Price</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-2.5 text-gray-500">₹</span>
                                            <input
                                                type="number"
                                                className="w-full bg-[#252525] border border-gray-700 rounded pl-8 pr-3 py-2 text-white focus:border-purple-500 outline-none"
                                                value={formData.price}
                                                onChange={e => setFormData({ ...formData, price: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-gray-400 text-sm mb-2">Tax</label>
                                        <select
                                            className="w-full bg-[#252525] border border-gray-700 rounded px-3 py-2 text-white focus:border-purple-500 outline-none appearance-none"
                                            value={formData.tax_rate}
                                            onChange={e => setFormData({ ...formData, tax_rate: e.target.value })}
                                        >
                                            <option value="5">5%</option>
                                            <option value="18">18%</option>
                                            <option value="28">28%</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-gray-400 text-sm mb-2">Unit of Measure</label>
                                    <select
                                        className="w-full bg-[#252525] border border-gray-700 rounded px-3 py-2 text-white focus:border-purple-500 outline-none appearance-none"
                                        value={formData.uom}
                                        onChange={e => setFormData({ ...formData, uom: e.target.value })}
                                    >
                                        <option value="Unit">Unit</option>
                                        <option value="KG">KG</option>
                                        <option value="Liter">Liter</option>
                                        <option value="Pack">Pack</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Variant Tab */}
                    {activeTab === 'variant' && (
                        <div className="animate-fade-in">
                            <div className="bg-[#1e1e1e] border border-gray-700 rounded-lg overflow-hidden">
                                <div className="grid grid-cols-12 bg-[#252525] p-2 text-xs font-bold text-gray-400 border-b border-gray-700 uppercase tracking-wider">
                                    <div className="col-span-3 pl-4">Attribute</div>
                                    <div className="col-span-3">Value</div>
                                    <div className="col-span-2">Unit</div>
                                    <div className="col-span-3">Extra Price</div>
                                    <div className="col-span-1"></div>
                                </div>

                                {/* Existing Variants */}
                                {formData.variants.map((v, idx) => (
                                    <div key={idx} className="grid grid-cols-12 p-3 text-sm border-b border-gray-800 items-center">
                                        <div className="col-span-3 pl-4 text-white">{v.attribute_name}</div>
                                        <div className="col-span-3 text-white">{v.attribute_value}</div>
                                        <div className="col-span-2 text-gray-400">{v.uom}</div>
                                        <div className="col-span-3 text-green-400">+₹{v.extra_price}</div>
                                        <div className="col-span-1 text-right pr-2">
                                            <button onClick={() => removeVariant(idx)} className="text-gray-500 hover:text-red-400"><Trash2 size={16} /></button>
                                        </div>
                                    </div>
                                ))}

                                {/* Add New Row */}
                                <div className="grid grid-cols-12 p-2 bg-[#2a2a2a]/50 text-sm items-center border-t border-gray-700">
                                    <div className="col-span-3 pl-2 pr-2">
                                        <input
                                            className="w-full bg-[#1a1a1a] border border-gray-600 rounded px-2 py-1 text-white text-xs outline-none focus:border-purple-500"
                                            value={newVariant.attribute_name}
                                            onChange={e => setNewVariant({ ...newVariant, attribute_name: e.target.value })}
                                        />
                                    </div>
                                    <div className="col-span-3 pr-2">
                                        <input
                                            className="w-full bg-[#1a1a1a] border border-gray-600 rounded px-2 py-1 text-white text-xs outline-none focus:border-purple-500"
                                            placeholder="e.g. 6"
                                            value={newVariant.attribute_value}
                                            onChange={e => setNewVariant({ ...newVariant, attribute_value: e.target.value })}
                                        />
                                    </div>
                                    <div className="col-span-2 pr-2">
                                        <select
                                            className="w-full bg-[#1a1a1a] border border-gray-600 rounded px-2 py-1 text-white text-xs outline-none focus:border-purple-500 appearance-none"
                                            value={newVariant.uom}
                                            onChange={e => setNewVariant({ ...newVariant, uom: e.target.value })}
                                        >
                                            <option value="Unit">Unit</option>
                                            <option value="KG">KG</option>
                                            <option value="Liter">Liter</option>
                                        </select>
                                    </div>
                                    <div className="col-span-3 pr-2 flex items-center gap-2">
                                        <span className="text-gray-500 text-xs">$</span>
                                        <input
                                            type="number"
                                            className="w-full bg-[#1a1a1a] border border-gray-600 rounded px-2 py-1 text-white text-xs outline-none focus:border-purple-500"
                                            value={newVariant.extra_price}
                                            onChange={e => setNewVariant({ ...newVariant, extra_price: e.target.value })}
                                        />
                                    </div>
                                    <div className="col-span-1 text-right pr-2">
                                        <button onClick={addVariant} className="text-purple-400 hover:text-purple-300 font-bold"><Plus size={18} /></button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ProductManager;
