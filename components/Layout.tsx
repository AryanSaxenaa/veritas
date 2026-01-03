import React, { useState, useEffect, useRef } from 'react';
import Navbar from './Navbar';
import CustomCursor from './CustomCursor';
import ShaderBackground from './ShaderBackground';
import Footer from './Footer';

interface LayoutProps {
    children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePos({ x: e.clientX, y: e.clientY });
        };

        const handleScroll = () => {
            setIsScrolled(window.scrollY > 0);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('scroll', handleScroll);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);

    return (
        <div className="relative w-full min-h-screen text-white bg-black font-sans selection:bg-blue-500/30">
            <CustomCursor mousePos={mousePos} />

            {/* Fixed WebGL Background shared across all pages */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                {/* We keep active=true always or manage it based on scroll for fancy effects if needed */}
                <ShaderBackground mousePos={mousePos} active={true} />
            </div>

            <Navbar />

            <main className="relative z-10 pt-20 min-h-screen">
                {children}
            </main>

            <Footer mousePos={mousePos} />
        </div>
    );
};

export default Layout;
