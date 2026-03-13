import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import {
    Plus, Trash2, GripVertical, Check, X, Palette
} from 'lucide-react';
import client from '../api/client';

const COLORS = [
    'bg-red-500', 'bg-blue-500', 'bg-pink-500',
    'bg-green-500', 'bg-orange-500', 'bg-purple-500',
    'bg-yellow-500', 'bg-gray-500'
];

const CategoryManager = () => {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);

    // New Category State
    const [isCreating, setIsCreating] = useState(false);
    const [newCatName, setNewCatName] = useState('');
    const [newCatColor, setNewCatColor] = useState('bg-gray-500');
    const [showColorPicker, setShowColorPicker] = useState(false);

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        try {
            const res = await client.get('/categories/');
            setCategories(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async () => {
        if (!newCatName.trim()) return;
        try {
            await client.post('/categories/', {
                name: newCatName,
                color: newCatColor
            });
            setNewCatName('');
            setNewCatColor('bg-gray-500');
            setIsCreating(false);
            fetchCategories();
        } catch (e) {
            alert("Failed to create category");
        }
    };

    const handleDelete = async (id) => {
        if (!confirm("Delete this category?")) return;
        try {
            await client.delete(`/categories/${id}`);
            fetchCategories();
        } catch (e) {
            alert("Failed to delete");
        }
    };

    const onDragEnd = async (result) => {
        if (!result.destination) return;

        const items = Array.from(categories);
        const [reorderedItem] = items.splice(result.source.index, 1);
        items.splice(result.destination.index, 0, reorderedItem);

        setCategories(items); // Optimistic update

        const ids = items.map(c => c.id);
        try {
            await client.put('/categories/reorder', { category_ids: ids });
        } catch (e) {
            console.error("Reorder failed", e);
            fetchCategories(); // Revert on error
        }
    };

    return (
        <div className="flex flex-col h-full bg-[#121212] text-gray-200 animate-fade-in p-6">
            <h1 className="text-2xl font-bold text-white mb-6">Category Management</h1>

            <div className="bg-[#1e1e1e] border border-gray-700 rounded-lg shadow-xl max-w-3xl">
                {/* Header */}
                <div className="grid grid-cols-12 bg-[#252525] p-3 text-sm font-medium text-gray-400 border-b border-gray-700">
                    <div className="col-span-1"></div>
                    <div className="col-span-10">Category</div>
                    <div className="col-span-1"></div>
                </div>

                {/* List */}
                <DragDropContext onDragEnd={onDragEnd}>
                    <Droppable droppableId="categories">
                        {(provided) => (
                            <div {...provided.droppableProps} ref={provided.innerRef}>
                                {categories.map((cat, index) => (
                                    <Draggable key={cat.id} draggableId={String(cat.id)} index={index}>
                                        {(provided) => (
                                            <div
                                                ref={provided.innerRef}
                                                {...provided.draggableProps}
                                                className="grid grid-cols-12 p-3 text-sm border-b border-gray-800 bg-[#1e1e1e] hover:bg-[#2a2a2a] items-center"
                                            >
                                                <div className="col-span-1 flex justify-center text-gray-600 cursor-grab" {...provided.dragHandleProps}>
                                                    <GripVertical size={16} />
                                                </div>
                                                <div className="col-span-10">
                                                    <span className={`px-4 py-1.5 rounded-md font-bold shadow-sm border border-white/10 inline-block ${cat.color} ${['yellow', 'cyan', 'lime', 'amber', 'orange', 'green'].some(c => cat.color.includes(c)) ? 'text-black' : 'text-white'}`}>
                                                        {cat.name}
                                                    </span>
                                                </div>
                                                <div className="col-span-1 text-right">
                                                    <button onClick={() => handleDelete(cat.id)} className="text-gray-500 hover:text-red-400">
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </Draggable>
                                ))}
                                {provided.placeholder}
                            </div>
                        )}
                    </Droppable>
                </DragDropContext>

                {/* Add Row */}
                {isCreating ? (
                    <div className="grid grid-cols-12 p-3 text-sm bg-[#2a2a2a]/50 items-center border-t border-purple-500/30">
                        <div className="col-span-1"></div>
                        <div className="col-span-8 pr-4">
                            <input
                                autoFocus
                                className="w-full bg-[#1a1a1a] border border-gray-600 rounded px-2 py-1 text-white outline-none focus:border-purple-500"
                                placeholder="Category Name"
                                value={newCatName}
                                onChange={e => setNewCatName(e.target.value)}
                            />
                        </div>
                        <div className="col-span-2 relative flex items-center gap-2">
                            <span className="text-gray-500 text-xs">Color:</span>
                            <button
                                onClick={() => setShowColorPicker(!showColorPicker)}
                                className={`w-6 h-6 rounded-full border border-gray-600 ${newCatColor} hover:scale-110 transition-transform`}
                            />
                            {showColorPicker && (
                                <div className="absolute top-8 left-0 bg-[#252525] border border-gray-700 p-2 rounded shadow-xl grid grid-cols-4 gap-2 z-50">
                                    {COLORS.map(c => (
                                        <button
                                            key={c}
                                            className={`w-6 h-6 rounded-full ${c} hover:border-white border border-transparent`}
                                            onClick={() => { setNewCatColor(c); setShowColorPicker(false); }}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="col-span-1 flex gap-2">
                            <button onClick={handleCreate} className="text-green-400 hover:text-green-300"><Check size={18} /></button>
                            <button onClick={() => setIsCreating(false)} className="text-red-400 hover:text-red-300"><X size={18} /></button>
                        </div>
                    </div>
                ) : (
                    <div className="p-2 border-t border-gray-700">
                        <button
                            onClick={() => setIsCreating(true)}
                            className="text-gray-400 hover:text-purple-400 text-sm flex items-center gap-2 px-2 py-1 transition-colors w-full"
                        >
                            <Plus size={16} /> Add New Category
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CategoryManager;
