import React, { useEffect, useState } from 'react';
import { carbonCreditService, CarbonCredit } from '../lib/blockchain';
import { useWallet } from '../hooks/useWallet';
import { Loader2, Leaf, ShieldCheck } from 'lucide-react';

const Dashboard: React.FC = () => {
    const { address, connect } = useWallet();
    const [credits, setCredits] = useState<CarbonCredit[]>([]);
    const [loading, setLoading] = useState(false);
    const [selling, setSelling] = useState<string | null>(null);

    useEffect(() => {
        if (address) {
            setLoading(true);
            carbonCreditService.getUserCredits(address)
                .then(setCredits)
                .catch(console.error)
                .finally(() => setLoading(false));
        }
    }, [address]);

    const handleSell = async (credit: any) => {
        const price = prompt("Enter price in ETH per ton:");
        if (!price || isNaN(parseFloat(price)) || parseFloat(price) <= 0) {
            if (price !== null) alert("Please enter a valid price greater than 0");
            return;
        }

        const quantity = prompt(`Enter quantity to sell (max ${credit.quantity}):`, credit.quantity.toString());
        if (!quantity || isNaN(parseInt(quantity)) || parseInt(quantity) <= 0) {
            if (quantity !== null) alert("Please enter a valid quantity");
            return;
        }

        if (parseInt(quantity) > credit.quantity) {
            alert(`You can only sell up to ${credit.quantity} credits`);
            return;
        }

        setSelling(credit.id || credit.tokenId);
        try {
            // Get the contract address for the carbon credit token
            const tokenAddress = import.meta.env.VITE_CONTRACT_ADDRESS_SEPOLIA || '0xbE3339E59F64e347fDb0a0E42FF213fC46967EF2';

            // 1. Blockchain: Approve & Create Listing
            const txHash = await carbonCreditService.createListing(
                tokenAddress,
                Number(credit.tokenId),
                parseInt(quantity),
                price
            );

            // 2. Backend Sync (Handled by Indexer listening to ListingCreated event)
            alert(`Listing created successfully!\n\nView on Etherscan:\nhttps://sepolia.etherscan.io/tx/${txHash}\n\nIt will appear in the Marketplace once confirmed.`);
            
            // Refresh credits to update balances
            if (address) {
                const updatedCredits = await carbonCreditService.getUserCredits(address);
                setCredits(updatedCredits);
            }
        } catch (e: any) {
            console.error(e);
            alert(`Failed to create listing: ${e.message || 'Unknown error'}`);
        } finally {
            setSelling(null);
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
                    <p className="text-gray-400 max-w-md mx-auto">Connect your wallet to view your carbon credit portfolio and track your environmental impact.</p>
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
            <div className="max-w-7xl mx-auto relative z-10">
                <header className="mb-12 animate-fade-in-up">
                    <h1 className="text-6xl font-extrabold mb-4 text-slate-900 tracking-tighter">My Assets</h1>
                    <p className="text-xl text-slate-500 font-light">Manage your carbon credit portfolio and retirement history.</p>
                </header>

                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                    </div>
                ) : credits.length === 0 ? (
                    <div className="p-12 text-center animate-fade-in-up">
                        <h3 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">No Carbon Credits Found</h3>
                        <p className="text-slate-500 max-w-md mx-auto text-lg font-light">You haven't purchased any credits yet. Visit the Marketplace to start your journey.</p>
                    </div>
                ) : (
                    <div className="space-y-0">
                        {credits.map((credit, i) => (
                            <div 
                                key={credit.id || i} 
                                className="group px-6 py-10 -mx-6 rounded-2xl border-b border-slate-200 last:border-b-0 transition-all duration-300 hover:bg-slate-50/70" 
                                style={{ animationDelay: `${i * 100}ms` }}
                            >
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                    {/* Left: Token Info */}
                                    <div className="flex-1">
                                        <div className="flex items-baseline gap-4 mb-3">
                                            <span className="text-sm font-mono text-slate-400">#{credit.tokenId}</span>
                                            <span className="text-sm text-slate-300">|</span>
                                            <span className="text-sm text-slate-500">{credit.vintage}</span>
                                        </div>
                                        <h4 className="text-2xl font-semibold text-slate-900 tracking-tight mb-1">
                                            {credit.name || `Carbon Credit`}
                                        </h4>
                                        {credit.registry && (
                                            <p className="text-sm text-slate-400">{credit.registry}</p>
                                        )}
                                    </div>

                                    {/* Right: Quantity & Action */}
                                    <div className="flex items-center gap-10">
                                        <div className="text-right">
                                            <div className="text-4xl font-light text-slate-900 tracking-tight">{credit.quantity}</div>
                                            <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">tonnes CO2e</div>
                                        </div>
                                        <button
                                            onClick={() => handleSell(credit)}
                                            disabled={selling === (credit.id || credit.tokenId)}
                                            className="px-6 py-3 border border-slate-900 text-slate-900 rounded-full hover:bg-slate-900 hover:text-white transition-all text-sm font-medium"
                                        >
                                            {selling === (credit.id || credit.tokenId) ? "Listing..." : "List for Sale"}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
