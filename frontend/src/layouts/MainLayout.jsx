import React from 'react';
import { Outlet } from 'react-router-dom';
import TopMenu from '../components/TopMenu';

const MainLayout = () => {
    return (
        <div className="min-h-screen font-sans text-gray-200 flex flex-col relative overflow-hidden">
            {/* Premium Background Layers */}
            <div className="premium-bg"></div>

            {/* Animated Blobs (Global) */}
            <div className="fixed top-[-10%] left-[-10%] w-96 h-96 bg-purple-600/20 rounded-full mix-blend-screen filter blur-[100px] opacity-40 animate-blob -z-40 pointer-events-none"></div>
            <div className="fixed top-[20%] right-[-10%] w-96 h-96 bg-blue-600/20 rounded-full mix-blend-screen filter blur-[100px] opacity-40 animate-blob animation-delay-2000 -z-40 pointer-events-none"></div>
            <div className="fixed bottom-[-20%] left-[20%] w-96 h-96 bg-pink-600/20 rounded-full mix-blend-screen filter blur-[100px] opacity-40 animate-blob animation-delay-4000 -z-40 pointer-events-none"></div>

            <TopMenu />

            <div className="flex-1 relative flex flex-col overflow-y-auto overflow-x-hidden z-10">
                <Outlet />
            </div>
        </div>
    );
};

export default MainLayout;
