import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../hooks/useWallet';
import { carbonCreditService } from '../lib/blockchain';
import { Leaf, Box, Send, FileText, CheckCircle, AlertCircle, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Issuer: React.FC = () => {
    const { user, token } = useAuth();
    const { address, connect } = useWallet();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        to: '',
        quantity: '',
        projectId: '',
        name: '',
        vintage: new Date().getFullYear().toString(),
        serialNumber: '',
        registry: 'Veritas',
        metadataURI: '',
        imageUrl: ''
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);

        if (!address) {
            setError('Please connect your wallet first.');
            return;
        }

        if (user?.role !== 'issuer' && user?.role !== 'admin') {
            setError('You do not have permission to issue credits.');
            return;
        }

        setLoading(true);
        try {
            // In a real app, we would upload metadata (name, description, image) to IPFS here 
            // and get the URI. For now, we assume metadataURI is provided or generated.
            const finalMetadataURI = formData.metadataURI || `https://api.veritas.io/metadata/${formData.projectId}`;

            const txHash = await carbonCreditService.issueCredits(
                formData.to,
                Number(formData.quantity),
                formData.projectId,
                formData.vintage,
                formData.serialNumber || `SN-${Date.now()}`,
                formData.registry,
                finalMetadataURI
            );

            // Sync with Backend (REMOVED: Now handled by Blockchain Indexer)
            // The backend indexer will automatically pick up the 'CreditIssued' event and update the DB.

            setSuccess(`Credits issued successfully! View on Etherscan: https://sepolia.etherscan.io/tx/${txHash}`);

            // Store additional metadata (imageUrl, name) in backend since blockchain only stores basic fields
            if (formData.imageUrl || formData.name) {
                try {
                    await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/credits/update-metadata`, {
                        method: 'POST',
                        headers: { 
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            projectId: formData.projectId,
                            name: formData.name,
                            imageUrl: formData.imageUrl
                        })
                    });
                } catch (e) {
                    console.warn('Failed to store additional metadata:', e);
                }
            }

            setFormData({
                to: '',
                quantity: '',
                projectId: '',
                name: '',
                vintage: new Date().getFullYear().toString(),
                serialNumber: '',
                registry: 'Veritas',
                metadataURI: '',
                imageUrl: ''
            });
        } catch (err: any) {
            console.error(err);
            setError(err.message || 'Failed to issue credits.');
        } finally {
            setLoading(false);
        }
    };

    if (user?.role !== 'issuer' && user?.role !== 'admin') {
        return (
            <div className="min-h-screen pt-24 px-6 flex flex-col items-center justify-center text-center">
                <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
                <h1 className="text-3xl font-bold mb-2">Access Restricted</h1>
                <p className="text-gray-400 max-w-md">
                    Only authorized Issuers and Admins can access this portal. Please contact an administrator if you believe this is an error.
                </p>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-24 pb-12 px-6 relative overflow-hidden text-slate-900">
            <div className="max-w-5xl mx-auto relative z-10">
                <header className="mb-10 animate-fade-in-up">
                    <h1 className="text-6xl font-extrabold text-slate-900 tracking-tighter mb-4">Credit Issuance</h1>
                    <p className="text-slate-500 text-lg font-light">Mint and issue verified carbon credits to project owners.</p>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Form Section */}
                    <div className="lg:col-span-2">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="relative overflow-hidden"
                        >
                            <form onSubmit={handleSubmit} className="space-y-8 relative z-10">

                                {/* Project Details */}
                                <div className="space-y-6">
                                    <h3 className="text-xl font-bold text-slate-900">
                                        Project Details
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="group space-y-1">
                                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Project Name</label>
                                            <div className="border-b border-slate-300 group-focus-within:border-emerald-500 transition-colors duration-300">
                                                <input
                                                    type="text"
                                                    name="name"
                                                    value={formData.name}
                                                    onChange={handleChange}
                                                    placeholder="e.g. Amazon Reforestation"
                                                    className="w-full bg-transparent py-2 text-slate-900 outline-none placeholder-slate-300"
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="group space-y-1">
                                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Project ID</label>
                                            <div className="border-b border-slate-300 group-focus-within:border-emerald-500 transition-colors duration-300">
                                                <input
                                                    type="text"
                                                    name="projectId"
                                                    value={formData.projectId}
                                                    onChange={handleChange}
                                                    placeholder="e.g. PU001"
                                                    className="w-full bg-transparent py-2 text-slate-900 outline-none placeholder-slate-300"
                                                    required
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="group space-y-1">
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Project Image URL (Optional)</label>
                                        <div className="border-b border-slate-300 group-focus-within:border-emerald-500 transition-colors duration-300">
                                            <input
                                                type="url"
                                                name="imageUrl"
                                                value={formData.imageUrl}
                                                onChange={handleChange}
                                                placeholder="https://example.com/project-image.jpg"
                                                className="w-full bg-transparent py-2 text-slate-900 outline-none placeholder-slate-300"
                                            />
                                        </div>
                                        {formData.imageUrl && (
                                            <div className="mt-3">
                                                <img 
                                                    src={formData.imageUrl} 
                                                    alt="Preview" 
                                                    className="w-32 h-20 object-cover rounded-lg border border-slate-200"
                                                    onError={(e) => (e.currentTarget.style.display = 'none')}
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <div className="group space-y-1">
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Metadata URI (Optional)</label>
                                        <div className="border-b border-slate-300 group-focus-within:border-emerald-500 transition-colors duration-300">
                                            <input
                                                type="text"
                                                name="metadataURI"
                                                value={formData.metadataURI}
                                                onChange={handleChange}
                                                placeholder="ipfs://..."
                                                className="w-full bg-transparent py-2 text-slate-900 outline-none placeholder-slate-300"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Issuance Details */}
                                <div className="space-y-6">
                                    <h3 className="text-xl font-bold text-slate-900">
                                        Issuance Details
                                    </h3>
                                    <div className="group space-y-1">
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Recipient Address</label>
                                        <div className="border-b border-slate-300 group-focus-within:border-emerald-500 transition-colors duration-300">
                                            <input
                                                type="text"
                                                name="to"
                                                value={formData.to}
                                                onChange={handleChange}
                                                placeholder="0x..."
                                                className="w-full bg-transparent py-2 text-slate-900 outline-none placeholder-slate-300 font-mono"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="group space-y-1">
                                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Quantity</label>
                                            <div className="border-b border-slate-300 group-focus-within:border-emerald-500 transition-colors duration-300">
                                                <input
                                                    type="number"
                                                    name="quantity"
                                                    value={formData.quantity}
                                                    onChange={handleChange}
                                                    placeholder="1000"
                                                    className="w-full bg-transparent py-2 text-slate-900 outline-none placeholder-slate-300"
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="group space-y-1">
                                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Vintage</label>
                                            <div className="border-b border-slate-300 group-focus-within:border-emerald-500 transition-colors duration-300">
                                                <input
                                                    type="text"
                                                    name="vintage"
                                                    value={formData.vintage}
                                                    onChange={handleChange}
                                                    placeholder="2025"
                                                    className="w-full bg-transparent py-2 text-slate-900 outline-none placeholder-slate-300"
                                                    required
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="group space-y-1">
                                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Serial Number</label>
                                            <div className="border-b border-slate-300 group-focus-within:border-emerald-500 transition-colors duration-300">
                                                <input
                                                    type="text"
                                                    name="serialNumber"
                                                    value={formData.serialNumber}
                                                    onChange={handleChange}
                                                    placeholder="Auto"
                                                    className="w-full bg-transparent py-2 text-slate-900 outline-none placeholder-slate-300"
                                                />
                                            </div>
                                        </div>
                                        <div className="group space-y-1">
                                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Registry</label>
                                            <div className="border-b border-slate-300 group-focus-within:border-emerald-500 transition-colors duration-300">
                                                <input
                                                    type="text"
                                                    name="registry"
                                                    value={formData.registry}
                                                    onChange={handleChange}
                                                    placeholder="Veritas"
                                                    className="w-full bg-transparent py-2 text-slate-900 outline-none placeholder-slate-300"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Status Messages */}
                                <AnimatePresence>
                                    {error && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm border-l-4 border-red-500"
                                        >
                                            {error}
                                        </motion.div>
                                    )}
                                    {success && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="bg-emerald-50 text-emerald-700 px-4 py-3 rounded-xl text-sm border-l-4 border-emerald-500 break-all"
                                        >
                                            {success}
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    disabled={loading || !address}
                                    className={`w-full py-4 rounded-full font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg
                                        ${loading
                                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                            : address
                                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200'
                                                : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                                        }
                                    `}
                                >
                                    {loading ? (
                                        <>Preparing Transaction...</>
                                    ) : !address ? (
                                        <>Wallet Not Connected</>
                                    ) : (
                                        <>
                                            Mint & Issue Credits
                                        </>
                                    )}
                                </button>
                            </form>
                        </motion.div>
                    </div>

                    {/* Guidelines Sidebar */}
                    <div className="space-y-6">
                        <div className="p-6">
                            <h3 className="text-xl font-bold mb-4 text-slate-900">
                                Issuance Guidelines
                            </h3>
                            <ul className="space-y-4">
                                <li className="flex gap-3 text-sm text-slate-500">
                                    <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0 mt-0.5 text-slate-600 font-bold text-xs">1</div>
                                    <span>Verify project ID corresponds to a registered project.</span>
                                </li>
                                <li className="flex gap-3 text-sm text-slate-500">
                                    <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0 mt-0.5 text-slate-600 font-bold text-xs">2</div>
                                    <span>Ensure vintage year is accurate.</span>
                                </li>
                                <li className="flex gap-3 text-sm text-slate-500">
                                    <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0 mt-0.5 text-slate-600 font-bold text-xs">3</div>
                                    <span>Double-check the Recipient Address (User Wallet).</span>
                                </li>
                            </ul>
                        </div>

                        {!address && (
                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                                <h3 className="text-lg font-bold text-slate-800 mb-2">Wallet Disconnected</h3>
                                <p className="text-sm text-slate-500 mb-4">You must connect your Ethereum wallet to sign the issuance transaction.</p>
                                <button onClick={() => connect()} className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-full text-sm transition-colors">
                                    Connect Wallet
                                </button>
                            </div>
                        )}

                        {address && (
                            <div className="bg-emerald-50 border-l-4 border-emerald-500 rounded-xl p-6 shadow-sm">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                    <h3 className="text-lg font-bold text-emerald-800">Connected</h3>
                                </div>
                                <p className="text-xs text-emerald-700 font-mono break-all font-medium">{address}</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Issuer;
