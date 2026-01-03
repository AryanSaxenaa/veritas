import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus, Mail, Lock, User, Wallet, ArrowRight } from 'lucide-react';

const Register: React.FC = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const { login } = useAuth(); // We'll log them in automatically after reg
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            // Using relative path '/api' to leverage Vite Proxy (avoids CORS/Port issues)
            const apiUrl = '/api';

            const res = await fetch(`${apiUrl}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });

            // Handle network errors (when res is undefined) or server errors
            if (!res) throw new Error("Network error - cannot reach server");

            const text = await res.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (err) {
                console.error("Server returned non-JSON:", text);
                throw new Error(text || "Server unreachable");
            }

            if (!res.ok) throw new Error(data.message || 'Registration failed');

            login(data.user, data.token);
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
                    <p className="text-slate-500 text-lg font-light animate-fade-in-up delay-100">Create your account</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm rounded-r-xl">
                        {error}
                    </div>
                )}

                <div className="animate-fade-in-up delay-200">
                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* Name Input */}
                        <div className="group space-y-1">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
                            <div className="border-b border-slate-300 group-focus-within:border-emerald-600 transition-colors duration-300">
                                <input
                                    type="text"
                                    required
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    className="w-full bg-transparent py-2 text-lg text-slate-900 outline-none placeholder-slate-300"
                                    placeholder="e.g. Kate Wilson"
                                />
                            </div>
                        </div>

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
                            className={`w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-full shadow-lg shadow-emerald-200 transition-all transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed mt-4
                                ${loading ? 'cursor-not-allowed opacity-70' : ''}
                            `}
                        >
                            {loading ? 'Creating Account...' : 'Continue →'}
                        </button>
                    </form>

                    <div className="mt-12 text-center border-t border-slate-200 pt-8">
                        <p className="text-slate-400 text-sm">
                            Already have an account?{' '}
                            <Link to="/login" className="text-emerald-600 font-bold hover:underline">
                                Log In
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;
