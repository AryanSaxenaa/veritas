import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, ArrowRight } from 'lucide-react';

const Login: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const apiUrl = import.meta.env.VITE_API_URL || '/api';

            const res = await fetch(`${apiUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            if (!res) throw new Error("Network error - cannot reach server");

            const text = await res.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (err) {
                console.error("Server returned non-JSON:", text);
                throw new Error("Server error/unreachable");
            }

            if (!res.ok) throw new Error(data.message || 'Login failed');

            login(data.result, data.token);
            navigate('/');
        } catch (err: any) {
            console.error(err);
            if (err.message === 'Failed to fetch') {
                setError('Cannot connect to server. Please ensure the backend is running on port 5000.');
            } else {
                setError(err.message);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center relative overflow-hidden text-slate-900">
            <div className="w-full max-w-md z-10 relative">
                <div className="text-center mb-10">
                    <h2 className="font-logo text-6xl text-slate-900 mb-2 tracking-tighter font-extrabold animate-fade-in-up">Veritas</h2>
                    <p className="text-slate-500 text-lg font-light animate-fade-in-up delay-100">Welcome back</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm rounded-r-xl">
                        {error}
                    </div>
                )}

                <div className="animate-fade-in-up delay-200">
                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* Email Input */}
                        <div className="group space-y-1">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
                            <div className="border-b border-slate-300 group-focus-within:border-emerald-600 transition-colors duration-300">
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    className="w-full bg-transparent py-2 text-lg text-slate-900 outline-none placeholder-slate-300"
                                    placeholder="name@example.com"
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div className="group space-y-1">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Password</label>
                            <div className="border-b border-slate-300 group-focus-within:border-emerald-600 transition-colors duration-300">
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    className="w-full bg-transparent py-2 text-lg text-slate-900 outline-none placeholder-slate-300"
                                    placeholder="••••••••"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full py-4 rounded-full font-bold text-lg shadow-lg transition-all transform hover:-translate-y-0.5
                                ${loading
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200'
                                }
                            `}
                        >
                            {loading ? 'Signing In...' : 'Log In'}
                        </button>
                    </form>

                    <div className="mt-12 text-center border-t border-slate-200 pt-8">
                        <p className="text-slate-400 text-sm">
                            Don't have an account?{' '}
                            <Link to="/register" className="text-emerald-600 font-bold hover:underline">
                                Create One
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
