import React, { useState, useEffect } from 'react';
import { carbonCreditService } from '../lib/blockchain';
import { useWallet } from '../hooks/useWallet';
import { Search, Filter, ShoppingBag, ArrowRight, X } from 'lucide-react';

const Marketplace: React.FC = () => {
    const { address, connect } = useWallet();
    const [listings, setListings] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedListing, setSelectedListing] = useState<any | null>(null);
    const [buyQty, setBuyQty] = useState('1');
    const [purchasing, setPurchasing] = useState(false);

    useEffect(() => {
        const fetchListings = async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/marketplace/listings`);
                if (response.ok) {
                    const data = await response.json();
                    setListings(data.listings || []);
                }
            } catch (e) {
                console.warn("Could not fetch listings", e);
            } finally {
                setLoading(false);
            }
        };
        fetchListings();
    }, []);

    const handlePurchase = async () => {
        if (!address) {
            connect();
            return;
        }
        if (!selectedListing) return;

        setPurchasing(true);
        try {
            const hash = await carbonCreditService.buyListing(
                Number(selectedListing.listingId), 
                Number(buyQty), 
                selectedListing.price
            );
            alert(`Purchase successful!\n\nView on Etherscan:\nhttps://sepolia.etherscan.io/tx/${hash}\n\nYour credits will appear in your Dashboard shortly.`);
            setSelectedListing(null);
            setBuyQty('1');
            // Refresh listings
            const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/marketplace/listings`);
            if (response.ok) {
                const data = await response.json();
                setListings(data.listings || []);
            }
        } catch (e: any) {
            console.error(e);
            alert(`Purchase failed: ${e.message}`);
        } finally {
            setPurchasing(false);
        }
    };

    const openPurchaseModal = (listing: any) => {
        if (!address) {
            connect();
            return;
        }
        setSelectedListing(listing);
        setBuyQty('1');
    };

    return (
        <div className="px-6 pb-20 pt-10 min-h-screen relative overflow-hidden text-slate-900">
            <div className="max-w-7xl mx-auto relative z-10">
                <div className="flex flex-col md:flex-row justify-between items-end mb-12">
                    <div className="animate-fade-in-up">
                        <h1 className="text-6xl font-extrabold mb-4 text-slate-900 tracking-tighter">
                            Global Market
                        </h1>
                        <p className="text-xl text-slate-500 max-w-2xl font-light">
                            Trade verified carbon credits directly on the blockchain. Transparent and Secure.
                        </p>
                    </div>

                    <div className="flex gap-4 mt-8 md:mt-0 animate-fade-in-up delay-100">
                        <div className="relative group">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-emerald-600 transition-colors" />
                            <input
                                type="text"
                                placeholder="Search projects..."
                                className="pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-full text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all w-72"
                            />
                        </div>
                        <button className="p-3 bg-white border border-slate-200 rounded-full hover:bg-slate-50 transition-all shadow-sm text-slate-600">
                            <Filter className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
                    </div>
                ) : listings.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {listings.map((l, i) => (
                            <div key={l.id} className="bg-transparent border-b border-slate-200 pb-6 hover:-translate-y-1 transition-all group duration-300" style={{ animationDelay: `${i * 100}ms` }}>
                                <div className="aspect-video bg-slate-100 rounded-2xl mb-6 overflow-hidden relative shadow-inner">
                                    {(l.image || l.imageUrl || l.metadata?.imageUrl) ? (
                                        <img src={l.image || l.imageUrl || l.metadata?.imageUrl} alt="Project" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <span className="text-slate-300 font-bold text-2xl font-logo">Veritas</span>
                                        </div>
                                    )}
                                    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-mono font-bold text-slate-900 shadow-sm">
                                        #{l.tokenId}
                                    </div>
                                </div>

                                <h3 className="text-2xl font-bold mb-2 text-slate-900 tracking-tight">{l.projectName || l.metadata?.name || 'Verified Project'}</h3>
                                <p className="text-sm text-slate-500 mb-6 truncate">{l.description || 'High quality carbon offset project verified on the blockchain.'}</p>

                                <div className="flex justify-between items-center text-sm mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
                                    <div className="flex flex-col">
                                        <span className="text-slate-400 text-xs uppercase tracking-wider font-bold">Price</span>
                                        <span className="text-lg font-mono text-slate-900 font-bold">{l.price} ETH</span>
                                    </div>
                                    <div className="flex flex-col text-right">
                                        <span className="text-slate-400 text-xs uppercase tracking-wider font-bold">Available</span>
                                        <span className="text-slate-900 font-mono font-bold">{l.quantity}</span>
                                    </div>
                                </div>

                                <button
                                    onClick={() => openPurchaseModal(l)}
                                    className="w-full py-4 bg-emerald-600 text-white rounded-full font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-200 hover:bg-emerald-700"
                                >
                                    Purchase Credits <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20 animate-fade-in-up">
                        <h3 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">Marketplace Empty</h3>
                        <p className="text-slate-500 max-w-md mx-auto mb-8 font-light">
                            No listings found. Check back later or list your own verified credits!
                        </p>
                        <ShoppingBag className="w-16 h-16 text-slate-300 mx-auto" />
                    </div>
                )}
            </div>

            {/* Purchase Modal */}
            {selectedListing && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-2xl font-bold text-slate-900">Purchase Credits</h3>
                            <button 
                                onClick={() => setSelectedListing(null)}
                                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                            >
                                <X className="w-5 h-5 text-slate-500" />
                            </button>
                        </div>

                        <div className="space-y-4 mb-6">
                            <div className="bg-slate-50 p-4 rounded-xl">
                                <p className="text-sm text-slate-500 mb-1">Project</p>
                                <p className="font-bold text-slate-900">{selectedListing.projectName || `Token #${selectedListing.tokenId}`}</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-slate-50 p-4 rounded-xl">
                                    <p className="text-sm text-slate-500 mb-1">Price per unit</p>
                                    <p className="font-bold text-slate-900">{selectedListing.price} ETH</p>
                                </div>
                                <div className="bg-slate-50 p-4 rounded-xl">
                                    <p className="text-sm text-slate-500 mb-1">Available</p>
                                    <p className="font-bold text-slate-900">{selectedListing.quantity}</p>
                                </div>
                            </div>

                            <div>
                                <label className="text-sm text-slate-500 mb-2 block">Quantity to buy</label>
                                <input
                                    type="number"
                                    min="1"
                                    max={selectedListing.quantity}
                                    value={buyQty}
                                    onChange={e => setBuyQty(e.target.value)}
                                    className="w-full p-3 border border-slate-200 rounded-xl text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
                                />
                            </div>

                            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                                <p className="text-sm text-emerald-600 mb-1">Total Cost</p>
                                <p className="text-2xl font-bold text-emerald-700">
                                    {(parseFloat(selectedListing.price) * parseInt(buyQty || '0')).toFixed(6)} ETH
                                </p>
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setSelectedListing(null)}
                                className="flex-1 py-3 border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handlePurchase}
                                disabled={purchasing || parseInt(buyQty) < 1 || parseInt(buyQty) > selectedListing.quantity}
                                className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {purchasing ? 'Processing...' : 'Confirm Purchase'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Marketplace;
