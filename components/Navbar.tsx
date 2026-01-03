import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../hooks/useWallet';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, User, Activity, Menu, X, Rocket, LogOut, Settings, Shield, Leaf, ShieldCheck } from 'lucide-react';
import logoImg from '../assets/logo.png';

const Navbar: React.FC = () => {
    const { user, logout, isAdmin } = useAuth();
    const { address, connect, disconnect } = useWallet();
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);

    const handleLogout = () => {
        disconnect(); // Disconnect wallet first
        logout();
        navigate('/login');
    };

    const navLinks = [
        { name: 'Marketplace', path: '/marketplace', icon: Globe },
        { name: 'Dashboard', path: '/dashboard', icon: Activity },
        { name: 'Retire', path: '/retire', icon: Rocket },
    ];

    return (
        <nav className="fixed top-0 left-0 w-full z-50 bg-white/70 backdrop-blur-lg border-b border-slate-200/50 h-20 transition-all duration-300">
            <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">

                {/* Logo */}
                <Link to="/" className="flex items-center gap-3 group">
                    <img src={logoImg} alt="Veritas" className="h-10 w-auto" />
                    <span className="font-logo text-4xl tracking-normal text-slate-900">Veritas</span>
                </Link>

                {/* Desktop Nav */}
                <div className="hidden md:flex items-center gap-8">
                    {user && navLinks.map((link) => (
                        <Link
                            key={link.name}
                            to={link.path}
                            className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-emerald-600 transition-colors tracking-tight"
                        >
                            {link.name}
                        </Link>
                    ))}
                    {isAdmin && (
                        <Link to="/admin" className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-emerald-600 transition-colors tracking-tight">
                            Admin
                        </Link>
                    )}
                    {(user?.role === 'issuer' || user?.role === 'admin') && (
                        <Link to="/issuer" className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-emerald-600 transition-colors tracking-tight">
                            Issue Credits
                        </Link>
                    )}
                    {(user?.role === 'verifier' || user?.role === 'admin') && (
                        <Link to="/verifier" className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-emerald-600 transition-colors tracking-tight">
                            Verify
                        </Link>
                    )}
                </div>

                {/* Right Side Actions */}
                <div className="hidden md:flex items-center gap-4">
                    {/* User Auth State */}
                    {user ? (
                        <div className="relative group">
                            <button className="flex items-center gap-3 pl-2 hover:opacity-80 transition-opacity">
                                <div className="text-right hidden lg:block">
                                    <div className="text-sm font-bold text-slate-900 leading-tight">{user.name}</div>
                                    <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">{user.role}</div>
                                </div>
                                <div className="w-10 h-10 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center overflow-hidden">
                                    <User className="w-5 h-5 text-slate-500" />
                                </div>
                            </button>

                            {/* Dropdown */}
                            <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all transform origin-top-right">
                                <div className="p-3 border-b border-slate-100">
                                    {address ? (
                                        <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                            <span className="text-xs font-mono text-slate-600">{address.slice(0, 6)}...{address.slice(-4)}</span>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => connect()}
                                            className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-600 font-medium hover:bg-slate-50 flex items-center gap-2"
                                        >
                                            <div className="w-2 h-2 rounded-full bg-slate-400 animate-pulse" />
                                            Connect Wallet
                                        </button>
                                    )}
                                </div>
                                <div className="p-2">
                                    <button onClick={handleLogout} className="w-full text-left px-4 py-2 rounded-lg text-sm text-red-600 font-bold hover:bg-red-50 flex items-center gap-2">
                                        <LogOut className="w-4 h-4" /> Logout
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3">
                            <Link to="/login" className="text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors">Log In</Link>
                            <Link to="/register" className="px-6 py-2.5 bg-slate-900 text-white rounded-full text-sm font-bold hover:bg-slate-800 transition-colors shadow-lg shadow-slate-200">Sign Up</Link>
                        </div>
                    )}
                </div>

                {/* Mobile Menu Button */}
                <button onClick={() => setIsOpen(!isOpen)} className="md:hidden p-2 text-slate-900">
                    {isOpen ? <X /> : <Menu />}
                </button>
            </div>

            {/* Mobile Menu */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="fixed inset-0 top-20 bg-white z-40 p-6 flex flex-col gap-6 md:hidden border-t border-slate-100"
                    >
                        {/* Mobile Links */}
                        {navLinks.map((link) => (
                            <Link
                                key={link.name}
                                to={link.path}
                                onClick={() => setIsOpen(false)}
                                className="text-2xl font-bold text-slate-600 hover:text-emerald-600 flex items-center gap-4"
                            >
                                {link.name}
                            </Link>
                        ))}
                        {isAdmin && (
                            <Link to="/admin" onClick={() => setIsOpen(false)} className="text-2xl font-bold text-slate-600 hover:text-emerald-600 flex items-center gap-4">
                                Admin Dashboard
                            </Link>
                        )}
                        {(user?.role === 'issuer' || user?.role === 'admin') && (
                            <Link to="/issuer" onClick={() => setIsOpen(false)} className="text-2xl font-bold text-slate-600 hover:text-emerald-600 flex items-center gap-4">
                                Issue Credits
                            </Link>
                        )}
                        {(user?.role === 'verifier' || user?.role === 'admin') && (
                            <Link to="/verifier" onClick={() => setIsOpen(false)} className="text-2xl font-bold text-slate-600 hover:text-emerald-600 flex items-center gap-4">
                                Verify
                            </Link>
                        )}

                        <div className="h-px bg-slate-100 my-4" />

                        {user ? (
                            <button onClick={() => { handleLogout(); setIsOpen(false); }} className="text-xl font-bold text-red-500 flex items-center gap-4">
                                <LogOut className="w-6 h-6" /> Logout
                            </button>
                        ) : (
                            <div className="flex flex-col gap-4">
                                <Link to="/login" onClick={() => setIsOpen(false)} className="w-full py-4 text-center rounded-xl bg-slate-100 font-bold text-slate-900">Log In</Link>
                                <Link to="/register" onClick={() => setIsOpen(false)} className="w-full py-4 text-center rounded-xl bg-slate-900 text-white font-bold">Sign Up</Link>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </nav>
    );
};

export default Navbar;
