import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../hooks/useWallet';
import { ShieldCheck, UserCheck, Send, AlertCircle, FileText } from 'lucide-react';

const RoleApplication: React.FC = () => {
    const { token, user } = useAuth();
    const { address } = useWallet();
    const [role, setRole] = useState<'issuer' | 'verifier'>('issuer');
    const [justification, setJustification] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/request-role`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    requestedRole: role,
                    justification,
                    walletAddress: address || user?.walletAddress
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Submission failed');

            setSuccess(true);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="min-h-screen pt-20 flex items-center justify-center bg-slate-50 px-4">
                <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Send className="w-8 h-8 text-emerald-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800 mb-2">Application Submitted!</h2>
                    <p className="text-slate-500 mb-6">
                        Your request to become a {role === 'issuer' ? 'Carbon Credit Issuer' : 'Project Verifier'} has been sent to the auditing team.
                        We will review your application and network reputation shortly.
                    </p>
                    <button onClick={() => window.location.href = '/dashboard'} className="text-emerald-600 font-bold hover:underline">
                        Return to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-24 pb-12 px-6 flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
            <div className="max-w-2xl w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
                <div className="bg-slate-900 p-8 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
                    <h1 className="text-3xl font-bold mb-2">Partner Application</h1>
                    <p className="text-slate-400">Join the ecosystem as a verified entity.</p>
                </div>

                <div className="p-8">
                    {error && (
                        <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg flex items-center gap-2 text-sm border border-red-100">
                            <AlertCircle className="w-4 h-4 text-red-500" />
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">

                        {/* Role Selection */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <label className={`
                                cursor-pointer p-6 rounded-xl border-2 transition-all flex flex-col items-center gap-2 text-center
                                ${role === 'issuer' ? 'border-emerald-500 bg-emerald-50/50' : 'border-slate-200 hover:border-slate-300'}
                            `}>
                                <input type="radio" name="role" value="issuer" className="hidden" checked={role === 'issuer'} onChange={() => setRole('issuer')} />
                                <div>
                                    <div className="font-bold text-slate-800">Become an Issuer</div>
                                    <div className="text-xs text-slate-500 mt-1">Mint & Retire Credits</div>
                                </div>
                            </label>

                            <label className={`
                                cursor-pointer p-6 rounded-xl border-2 transition-all flex flex-col items-center gap-2 text-center
                                ${role === 'verifier' ? 'border-emerald-500 bg-emerald-50/50' : 'border-slate-200 hover:border-slate-300'}
                            `}>
                                <input type="radio" name="role" value="verifier" className="hidden" checked={role === 'verifier'} onChange={() => setRole('verifier')} />
                                <div>
                                    <div className="font-bold text-slate-800">Become a Verifier</div>
                                    <div className="text-xs text-slate-500 mt-1">Audit & Verify Projects</div>
                                </div>
                            </label>
                        </div>

                        {/* Justification */}
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                                <FileText className="w-4 h-4 text-slate-400" />
                                Organization Details & Justification
                            </label>
                            <textarea
                                required
                                rows={5}
                                value={justification}
                                onChange={e => setJustification(e.target.value)}
                                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-slate-400 focus:bg-white transition-all outline-none text-sm text-slate-800"
                                placeholder="Describe your organization, providing links to public registries or websites validating your status in the carbon market..."
                            />
                        </div>

                        {/* Submit */}
                        <button type="submit" disabled={loading} className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl">
                            {loading ? 'Submitting...' : 'Submit Application'}
                        </button>

                    </form>
                </div>
            </div>
        </div>
    );
};

export default RoleApplication;
