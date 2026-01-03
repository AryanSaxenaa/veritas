import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../hooks/useWallet';
import { carbonCreditService } from '../lib/blockchain';
import { CheckCircle, AlertCircle, FileText, Search, ShieldCheck, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Verifier: React.FC = () => {
    const { user, token } = useAuth();
    const { address, connect } = useWallet();
    const [auditQueue, setAuditQueue] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [verifying, setVerifying] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [hasChainRole, setHasChainRole] = useState<boolean | null>(null);

    // Check Chain Role
    useEffect(() => {
        const checkRole = async () => {
            if (address) {
                const VERIFIER_ROLE = "0xfc8945b0c9527ec56114eb91629851722e96497f6c340a5a679237c22262a05d"; // keccak256("VERIFIER_ROLE")
                // Or better, use service
                const has = await carbonCreditService.hasRole(VERIFIER_ROLE, address);
                setHasChainRole(has);
            }
        };
        checkRole();
    }, [address]);

    // Fetch pending (unverified) credits from the backend
    useEffect(() => {
        if (token) {
            fetchPendingCredits();
        }
    }, [token]);

    const fetchPendingCredits = async () => {
        setLoading(true);
        try {
            // Use dedicated /pending endpoint for unverified credits
            const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/credits/pending`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) {
                throw new Error("Failed to fetch pending credits from backend");
            }

            const data = await res.json();
            setAuditQueue(data);

        } catch (error) {
            console.error("Error fetching audit queue:", error);
            setAuditQueue([]); // Ensure empty on error, NO MOCK DATA
        } finally {
            setLoading(false);
        }
    };

    const fixPermissions = async () => {
        if (!address) return;
        try {
            if (!confirm("You are Admin but missing on-chain Verifier permissions. Grant yourself the role to fix this?")) return;
            // Grant myself the Verifier Role
            const tx = await carbonCreditService.grantRole('verifier', address);
            alert(`Permissions granted!\\n\\nView on Etherscan:\\nhttps://sepolia.etherscan.io/tx/${tx}\\n\\nPlease wait for confirmation then refresh page.`);
        } catch (e: any) {
            console.error(e);
            alert("Failed to grant permissions: " + e.message);
        }
    };

    const handleVerify = async (credit: any) => {
        if (!confirm(`Are you sure you want to verify Project ${credit.projectId}?`)) return;
        if (!address) return alert("Please connect your wallet first.");

        const creditId = credit._id || credit.id || credit.tokenId;
        setVerifying(creditId);
        try {
            // 1. Prepare new metadata (append /verified to track verification)
            const newMetadataURI = (credit.metadataURI || '') + "/verified";

            // 2. Call Blockchain - this emits MetadataUpdated event which indexer catches
            const tx = await carbonCreditService.verifyCredit(credit.tokenId, newMetadataURI);

            // 3. Update UI
            setSuccessMsg(`Verification Successful! View on Etherscan: https://sepolia.etherscan.io/tx/${tx}`);

            // Allow animation to play, then refresh the list
            setTimeout(async () => {
                // Refresh the pending credits list from backend
                await fetchPendingCredits();
                setVerifying(null);
                setSuccessMsg(null);
            }, 3000);

        } catch (error: any) {
            console.error(error);
            alert(`Verification Failed: ${error.message}`);
            setVerifying(null);
        }
    };

    if (user?.role !== 'verifier' && user?.role !== 'admin') {
        return (
            <div className="min-h-screen pt-24 px-6 flex flex-col items-center justify-center text-center">
                <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
                <h1 className="text-3xl font-bold font-heading mb-2">Access Restricted</h1>
                <p className="text-gray-400 max-w-md">
                    Only authorized Verifiers and Admins can access the Audit Dashboard.
                </p>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-24 pb-12 px-6 relative overflow-hidden text-slate-900">
            <div className="max-w-6xl mx-auto relative z-10">
                <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-4 animate-fade-in-up">
                    <div>
                        <h1 className="text-6xl font-extrabold text-slate-900 tracking-tighter mb-2">Verification Dashboard</h1>
                        <p className="text-slate-500 text-lg font-light">Audit, review, and certify carbon credit projects on-chain.</p>
                    </div>

                    {!address ? (
                        <button onClick={() => connect()} className="px-6 py-3 bg-blue-600 text-white rounded-full font-bold animate-pulse hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200">
                            Connect Auditor Wallet
                        </button>
                    ) : (
                        <div className="text-right">
                            <div className="text-xs text-blue-600 font-bold mb-1 uppercase tracking-wider">● Authenticated Auditor</div>
                            <div className="text-sm font-mono bg-blue-50 px-4 py-2 rounded-lg border border-blue-100 text-blue-900">{address}</div>
                        </div>
                    )}
                </header>

                {successMsg && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-8 p-4 bg-emerald-50 border-emerald-500 border-l-4 rounded-r-xl text-emerald-700 font-bold flex items-center gap-3 shadow-sm"
                    >
                        {successMsg}
                    </motion.div>
                )}

                <div className="grid grid-cols-1 gap-6">
                    {loading ? (
                        <div className="text-center py-20 text-slate-400">Loading Audit Queue...</div>
                    ) : auditQueue.length === 0 ? (
                        <div className="text-center py-20 animate-fade-in-up">
                            <h3 className="text-xl font-bold text-slate-900 mb-2">All Caught Up!</h3>
                            <p className="text-slate-500">No pending credits require verification at this time.</p>
                        </div>
                    ) : (
                        auditQueue.map((credit, i) => (
                            <motion.div
                                key={credit.id}
                                layout
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="border-b border-slate-200 pb-8 flex flex-col lg:flex-row gap-8 justify-between items-start lg:items-center relative z-10 group"
                                style={{ animationDelay: `${i * 100}ms` }}
                            >
                                <div className="space-y-4 flex-grow">
                                    <div className="flex items-center gap-3">
                                        <span className="px-3 py-1 bg-amber-100 text-amber-700 text-[10px] font-bold uppercase rounded-full tracking-wider shadow-sm">Pending Audit</span>
                                        <h3 className="text-2xl font-bold text-slate-900 font-heading">{credit.name}</h3>
                                    </div>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-sm text-slate-500">
                                        <div>
                                            <span className="block text-xs uppercase text-slate-400 font-bold mb-1">Project ID</span>
                                            <span className="font-mono text-slate-900 font-bold bg-slate-100 px-2 py-1 rounded border border-slate-200">{credit.projectId}</span>
                                        </div>
                                        <div>
                                            <span className="block text-xs uppercase text-slate-400 font-bold mb-1">Vintage</span>
                                            <span className="text-slate-900 font-bold">{credit.vintage}</span>
                                        </div>
                                        <div>
                                            <span className="block text-xs uppercase text-slate-400 font-bold mb-1">Quantity</span>
                                            <span className="text-slate-900 font-bold">{credit.quantity} Tons</span>
                                        </div>
                                        <div>
                                            <span className="block text-xs uppercase text-slate-400 font-bold mb-1">Issuer</span>
                                            <span className="font-mono text-slate-600 text-xs bg-slate-100 px-2 py-1 rounded border border-slate-200">{credit.issuer?.slice(0, 8)}...</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-blue-500 mt-2 font-bold hover:underline cursor-pointer w-fit">
                                        <FileText className="w-3 h-3" />
                                        <a href="#" className="">View Project Design Document (PDD)</a>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4 w-full lg:w-auto mt-4 lg:mt-0">
                                    <button
                                        onClick={() => window.open(`https://ipfs.io/ipfs/${credit.metadataURI.replace('ipfs://', '')}`, '_blank')}
                                        className="hidden md:flex px-5 py-3 bg-slate-100 hover:bg-slate-200 rounded-full font-bold text-slate-700 text-sm items-center gap-2 transition-colors cursor-pointer border border-slate-200"
                                    >
                                        <ExternalLink className="w-4 h-4" /> Inspect Data
                                    </button>

                                    <button
                                        onClick={() => handleVerify(credit)}
                                        disabled={!!verifying || !address}
                                        className={`flex-1 md:flex-none px-8 py-4 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg
                                            ${verifying === credit.id
                                                ? 'bg-blue-100 text-blue-400 cursor-wait'
                                                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200 hover:-translate-y-0.5'
                                            }
                                            disabled:opacity-50 disabled:cursor-not-allowed
                                        `}
                                    >
                                        {verifying === credit.id ? (
                                            <>Processing...</>
                                        ) : (
                                            <>
                                                <ShieldCheck className="w-4 h-4" /> Verify & Sign
                                            </>
                                        )}
                                    </button>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default Verifier;
