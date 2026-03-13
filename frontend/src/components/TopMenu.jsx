import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LayoutGrid, Search } from 'lucide-react';

const TopMenu = () => {
    const [openMenu, setOpenMenu] = useState(null);
    const navigate = useNavigate();
    const location = useLocation();

    // Mapping of Menu Group -> { SubItemLabel: RoutePath }
    // Using simple structure where value is array of strings if subitems don't map directly to paths?
    // Let's use objects for precise mapping.

    const menuStructure = {
        Overview: [
            { label: 'Sessions', path: '/dashboard' }
        ],
        Orders: [
            { label: 'Orders', path: '/orders' },
            { label: 'Payment', path: '/payments' },
            { label: 'Customer', path: '/customers' }
        ],
        Products: [
            { label: 'Products', path: '/products' },
            { label: 'Category', path: '/categories' }
        ],
        Reporting: [
            { label: 'Sales Analysis', path: '/reporting' }
        ],
        Configuration: [
            { label: 'Floor Plan', path: '/floor-plan' },
            { label: 'Mobile Order', path: '/settings/mobile' }
        ]
    };

    const isActive = (path) => location.pathname === path;
    const isGroupActive = (items) => items.some(item => isActive(item.path));

    return (
        <div className="bg-[#1e1e1e] text-gray-300 px-4 py-2 flex items-center justify-between border-b border-gray-700 relative select-none" onClick={() => setOpenMenu(null)}>
            <div className="flex items-center space-x-8">
                {/* Logo / Brand */}
                <div className="font-bold text-white text-lg flex items-center gap-2 cursor-pointer" onClick={() => navigate('/dashboard')}>
                    <div className="bg-purple-600 p-1 rounded">
                        <LayoutGrid size={18} color="white" />
                    </div>
                    <span className="hidden md:inline">Odoo Cafe</span>
                </div>

                {/* Menu Items */}
                <nav className="flex space-x-6">
                    {Object.entries(menuStructure).map(([group, items]) => (
                        <div key={group} className="relative group">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenMenu(openMenu === group ? null : group);
                                }}
                                className={`text-sm hover:text-white transition-colors flex items-center gap-1 px-2 py-1 rounded ${isGroupActive(items) || openMenu === group ? 'text-white font-medium bg-white/5' : ''}`}
                            >
                                {group}
                            </button>

                            {/* Dropdown */}
                            {(openMenu === group) && (
                                <div className="absolute top-full left-0 mt-1 w-48 bg-[#2a2a2a] border border-gray-600 shadow-xl rounded z-50 py-1 animate-fade-in">
                                    {items.map(sub => (
                                        <button
                                            key={sub.label}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(sub.path);
                                                setOpenMenu(null);
                                            }}
                                            className={`block w-full text-left px-4 py-2 text-sm transition-colors ${isActive(sub.path) ? 'bg-purple-600 text-white' : 'text-gray-300 hover:bg-white/10 hover:text-white'}`}
                                        >
                                            {sub.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </nav>
            </div>

            {/* User / Search Placeholder */}
            <div className="flex items-center space-x-4">
                <div className="bg-[#2a2a2a] px-3 py-1 rounded flex items-center text-sm border border-gray-600 focus-within:border-purple-500 transition-colors">
                    <Search size={14} className="mr-2 text-gray-500" />
                    <input placeholder="Search..." className="bg-transparent outline-none w-32 placeholder-gray-600 text-gray-300" />
                </div>
            </div>
        </div>
    );
};

export default TopMenu;
