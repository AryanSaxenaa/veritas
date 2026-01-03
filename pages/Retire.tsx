import React, { useState, useEffect } from 'react';
import { carbonCreditService, CarbonCredit } from '../lib/blockchain';
import { useWallet } from '../hooks/useWallet';
import { Flame, ShieldCheck, AlertTriangle, ArrowRight, Loader2 } from 'lucide-react';

const Retire: React.FC = () => {
    const { address, connect } = useWallet();
    const [tokenId, setTokenId] = useState('');
    const [amount, setAmount] = useState('');
    const [reason, setReason] = useState('');
    const [isRetiring, setIsRetiring] = useState(false);
    const [credits, setCredits] = useState<CarbonCredit[]>([]);
    const [loadingCredits, setLoadingCredits] = useState(false);

    useEffect(() => {
        if (address) {
            setLoadingCredits(true);
            carbonCreditService.getUserCredits(address)
                .then(setCredits)
                .catch(console.error)
                .finally(() => setLoadingCredits(false));
        }
    }, [address]);

    const handleRetire = async () => {
        if (!address) {
            connect();
            return;
        }
        if (!tokenId || !amount || !reason) {
            alert("Please fill all fields");
            return;
        }

        setIsRetiring(true);
        try {
            const tx = await carbonCreditService.retireCredits(Number(tokenId), Number(amount), reason);
            alert(`Retirement Successful!\n\nView on Etherscan:\nhttps://sepolia.etherscan.io/tx/${tx}`);
            setTokenId('');
            setAmount('');
            setReason('');
        } catch (error: any) {
            console.error(error);
            alert("Retirement Failed: " + error.message);
        } finally {
            setIsRetiring(false);
        }
    };

    if (!address) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-6 animate-fade-in-up">
                <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                    <ShieldCheck className="w-10 h-10 text-gray-400" />
                </div>
                <div>
                    <h2 className="text-3xl font-bold font-heading mb-2">Connect Wallet</h2>
                    <p className="text-gray-400 max-w-md mx-auto">You must connect your wallet to retire carbon credits.</p>
                </div>
                <button
                    onClick={() => connect()}
                    className="px-8 py-3 bg-white text-black rounded-full font-bold hover:bg-gray-200 transition-all shadow-lg hover:shadow-white/20 hover:scale-105 active:scale-95"
                >
                    Connect Wallet
                </button>
            </div>
        );
    }

    return (
        <div className="px-6 pb-20 pt-10 min-h-screen relative overflow-hidden text-slate-900">
            <div className="max-w-4xl mx-auto relative z-10">
                <header className="mb-12 animate-fade-in-up text-center">
                    <h1 className="text-6xl font-extrabold mb-4 text-slate-900 tracking-tighter">Retire Credits</h1>
                    <p className="text-xl text-slate-500 font-light">Permanently retire carbon credits from circulation to offset your footprint.</p>
                </header>

                <div className="animate-fade-in-up delay-100 relative overflow-hidden">
                    <div className="space-y-8 relative z-10">
                        <div className="bg-amber-50/50 border border-amber-200 p-5 rounded-xl">
                            <h3 className="font-bold text-amber-800 mb-1">Permanent Action</h3>
                            <p className="text-amber-700/80 text-sm">Retired credits are burned and removed from circulation. This action cannot be undone.</p>
                        </div>

                        {/* User's Credits List */}
                        {loadingCredits ? (
                            <div className="flex items-center justify-center py-8">
                                <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                                <span className="ml-2 text-slate-500">Loading your credits...</span>
                            </div>
                        ) : credits.length > 0 ? (
                            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                                <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-3">Your Credits (Click to Select)</h3>
                                <div className="grid gap-2 max-h-48 overflow-y-auto">
                                    {credits.map((credit) => (
                                        <button
                                            key={credit.tokenId}
                                            onClick={() => {
                                                setTokenId(credit.tokenId.toString());
                                                setAmount(credit.quantity.toString());
                                            }}
                                            className={`w-full text-left p-3 rounded-lg border transition-all ${
                                                tokenId === credit.tokenId.toString()
                                                    ? 'bg-emerald-100 border-emerald-500'
                                                    : 'bg-white border-slate-200 hover:border-emerald-300'
                                            }`}
                                        >
                                            <div className="flex justify-between items-center">
                                                <div>
                                                    <span className="font-bold text-emerald-700">Token ID: {credit.tokenId}</span>
                                                    <span className="text-slate-500 ml-2">({credit.name || 'Carbon Credit'})</span>
                                                </div>
                                                <span className="font-mono text-slate-700">{credit.quantity} tonnes</span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="bg-slate-50 rounded-xl p-6 text-center border border-slate-200">
                                <p className="text-slate-500">No credits found. Purchase credits from the Marketplace first.</p>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="group space-y-1">
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Token ID</label>
                                <div className="border-b border-slate-300 group-focus-within:border-emerald-500 transition-colors duration-300">
                                    <input
                                        type="number"
                                        value={tokenId}
                                        onChange={(e) => setTokenId(e.target.value)}
                                        className="w-full bg-transparent py-2 text-lg text-slate-900 outline-none placeholder-slate-300"
                                        placeholder="e.g. 1"
                                        readOnly={credits.length > 0}
                                    />
                                </div>
                                {credits.length > 0 && <p className="text-xs text-slate-400 mt-1">Click a credit above to select</p>}
                            </div>
                            <div className="group space-y-1">
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Amount to Retire</label>
                                <div className="border-b border-slate-300 group-focus-within:border-emerald-500 transition-colors duration-300">
                                    <input
                                        type="number"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        className="w-full bg-transparent py-2 text-lg text-slate-900 outline-none placeholder-slate-300"
                                        placeholder="e.g. 10"
                                        max={credits.find(c => c.tokenId.toString() === tokenId)?.quantity || undefined}
                                    />
                                </div>
                                {tokenId && credits.find(c => c.tokenId.toString() === tokenId) && (
                                    <p className="text-xs text-slate-400 mt-1">Max: {credits.find(c => c.tokenId.toString() === tokenId)?.quantity} tonnes</p>
                                )}
                            </div>
                        </div>

                        <div className="group space-y-1">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Retirement Reason</label>
                            <div className="border-b border-slate-300 group-focus-within:border-emerald-500 transition-colors duration-300">
                                <textarea
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    className="w-full bg-transparent py-2 text-lg text-slate-900 outline-none placeholder-slate-300 h-24 resize-none"
                                    placeholder="e.g. Offsetting Q1 2025 corporate travel emissions..."
                                />
                            </div>
                        </div>

                        <button
                            onClick={handleRetire}
                            disabled={isRetiring}
                            className={`
                                w-full py-4 rounded-full font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg
                                ${isRetiring
                                    ? 'bg-slate-100 cursor-not-allowed text-slate-400'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200 hover:-translate-y-0.5'
                                }
                            `}
                        >
                            {isRetiring ? (
                                <>Processing...</>
                            ) : (
                                <>
                                    Burn & Retire Credits
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Retire;
