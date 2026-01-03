import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { carbonCreditService } from '../lib/blockchain';
import { useWallet } from '../hooks/useWallet';
import { Shield, Users, Check, X, Code, Send } from 'lucide-react';

const Admin: React.FC = () => {
    const { isAdmin, token, user } = useAuth();
    const { address, connect } = useWallet();
    const [users, setUsers] = useState<any[]>([]);
    const [requests, setRequests] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    // Issue Credit State
    const [issueData, setIssueData] = useState({
        to: '',
        quantity: 0,
        projectId: 'PU001',
        vintage: '2025',
        serialNumber: '',
        registry: 'Veritas',
        metadataURI: 'https://api.veritas.io/metadata/sample'
    });

    useEffect(() => {
        if (isAdmin && token) {
            fetchUsers();
            fetchRequests();
        }
    }, [isAdmin, token]);

    const fetchUsers = async () => {
        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/users`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            setUsers(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const fetchRequests = async () => {
        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/role-requests`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            setRequests(data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleApproveRequest = async (req: any) => {
        if (!confirm(`Approve ${req.userId.name} for ${req.requestedRole}?`)) return;
        setActionLoading(req._id);

        try {
            // 1. Grant Role on Blockchain (if wallet provided)
            if (req.walletAddress && address) {
                try {
                    const tx = await carbonCreditService.grantRole(req.requestedRole, req.walletAddress);
                    // Role granted successfully
                } catch (err: any) {
                    console.error("Chain Grant Failed:", err);
                    if (!confirm("Blockchain transaction failed. Continue updating Database only?")) return;
                }
            }

            // 2. Update Backend
            const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/approve-request`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ requestId: req._id })
            });

            if (res.ok) {
                alert("Request Approved.");
                fetchRequests();
                fetchUsers();
            }
        } catch (error: any) {
            alert(error.message);
        } finally {
            setActionLoading(null);
        }
    };

    const handleRejectRequest = async (requestId: string) => {
        if (!confirm("Reject this request?")) return;
        try {
            await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/reject-request`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ requestId })
            });
            fetchRequests();
        } catch (error) {
            console.error(error);
        }
    };

    const updateRole = async (userId: string, targetUserWallet: string, newRole: string) => {
        if (!confirm(`Confirm promotion of user to ${newRole}? This will update the Database AND the Blockchain(if wallet linked).`)) return;

        setActionLoading(userId);

        try {
            // 1. Update DB Role
            const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/update-role`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ userId, role: newRole })
            });

            if (!res.ok) throw new Error('Failed to update DB role');

            // 2. Update Blockchain Role (if wallet exists and admin is connected)
            if (targetUserWallet && address) {
                try {
                    if (newRole === 'user') {
                        // Revoke previous roles maybe? For now just grant.
                        // Simplification: "user" in DB implies no special role on chain usually, or revocation.
                        // We will implement revocation logic if needed, but for now let's focus on Granting.
                        // Actually, let's just log it.
                        console.log("Demoting to user on DB. Manual blockchain revocation required for full security.");
                    } else {
                        const tx = await carbonCreditService.grantRole(newRole, targetUserWallet);
                        console.log(`Blockchain Role Granted: ${tx} `);
                        alert(`Success! DB Updated & Blockchain Transaction Sent: ${tx} `);
                    }
                } catch (ethErr: any) {
                    console.error("Blockchain Error:", ethErr);
                    alert(`DB Updated, but Blockchain Failed: ${ethErr.message} `);
                }
            } else {
                alert('Role updated in Database only. (User has no wallet linked or Admin wallet not connected)');
            }

            fetchUsers();
        } catch (error: any) {
            console.error(error);
            alert(`Error: ${error.message} `);
        } finally {
            setActionLoading(null);
        }
    };

    const handleIssueCredits = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!address) return alert("Connect Wallet First");

        setActionLoading('issue');
        try {
            const tx = await carbonCreditService.issueCredits(
                issueData.to,
                Number(issueData.quantity),
                issueData.projectId,
                issueData.vintage,
                issueData.serialNumber || `SN - ${Date.now()} `,
                issueData.registry,
                issueData.metadataURI
            );
            alert(`Credits Issued Successfully! TX: ${tx} `);
        } catch (err: any) {
            console.error(err);
            alert(`Failed: ${err.message} `);
            alert(`Failed: ${err.message}`);
        } finally {
            setActionLoading(null);
        }
    };

    if (!isAdmin) {
        return (
            <div className="flex items-center justify-center h-screen pt-20 bg-slate-50 text-slate-900">
                <div className="text-center p-8 bg-white rounded-xl shadow-lg border border-slate-200">
                    <Shield className="w-16 h-16 text-red-500 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-slate-900">Access Denied</h1>
                    <p className="text-slate-500">You do not have administrative privileges.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-24 pb-12 px-6 relative overflow-hidden text-slate-900">
            <div className="max-w-6xl mx-auto relative z-10">
                <header className="mb-12 flex flex-col md:flex-row justify-between items-end gap-4">
                    <div>
                        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tighter mb-2">Admin Console</h1>
                        <p className="text-slate-500">Full control over user roles and asset issuance.</p>
                    </div>
                    {!address && (
                        <button onClick={() => connect()} className="px-5 py-2 bg-red-50 text-red-600 border border-red-200 rounded-full text-sm font-bold animate-pulse shadow-sm">
                            Wallet Disconnected - Connect to perform Blockchain Actions
                        </button>
                    )}
                    {address && (
                        <div className="text-right">
                            <div className="text-xs text-emerald-600 font-mono mb-1 font-bold">● NODE CONNECTED</div>
                            <div className="text-xs text-slate-500 font-mono bg-slate-100 px-3 py-1 rounded-full">{address}</div>
                        </div>
                    )}
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* User Management */}
                    <div className="lg:col-span-2 space-y-8">

                        {/* Pending Requests */}
                        {requests.length > 0 && (
                            <div className="space-y-4">
                                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                                    Pending Partner Applications
                                </h2>
                                <div className="space-y-4">
                                    {requests.map(req => (
                                        <div key={req._id} className="bg-white border border-slate-200 p-6 rounded-xl shadow-sm hover:shadow-md transition-all">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="font-bold text-slate-900">{req.userId?.name || 'Unknown User'}</span>
                                                        <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wide ${req.requestedRole === 'issuer' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                                                            }`}>
                                                            Requesting: {req.requestedRole}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-slate-500 mb-3">{req.userId?.email}</p>
                                                    <div className="bg-slate-50 p-3 rounded-lg text-sm text-slate-600 italic border border-slate-100">
                                                        "{req.justification}"
                                                    </div>
                                                    {req.walletAddress && (
                                                        <div className="mt-2 text-[10px] font-mono text-slate-400">
                                                            Wallet: {req.walletAddress}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => handleRejectRequest(req._id)}
                                                        className="px-3 py-1 text-xs font-bold text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    >
                                                        Reject
                                                    </button>
                                                    <button
                                                        onClick={() => handleApproveRequest(req)}
                                                        disabled={actionLoading === req._id}
                                                        className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition-colors shadow-lg shadow-slate-200"
                                                    >
                                                        {actionLoading === req._id ? 'Processing...' : 'Approve & Grant Role'}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <h2 className="text-xl font-bold text-slate-800">User Role Management</h2>
                        <div className="backdrop-blur-md bg-white/40 border border-white/50 rounded-2xl p-6 shadow-xl">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="text-slate-400 text-sm uppercase tracking-wider border-b border-slate-200">
                                            <th className="p-4 font-bold">Identity</th>
                                            <th className="p-4 font-bold">Role</th>
                                            <th className="p-4 font-bold">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-sm">
                                        {users.map(u => (
                                            <tr key={u._id} className="hover:bg-slate-50 transition-colors">
                                                <td className="p-4">
                                                    <div className="font-bold text-slate-900">{u.name}</div>
                                                    <div className="text-xs text-slate-500">{u.email}</div>
                                                    <div className="text-[10px] font-mono text-slate-400 mt-1">{u.walletAddress || 'No Wallet Linked'}</div>
                                                </td>
                                                <td className="p-4">
                                                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide
                                                        ${u.role === 'admin' ? 'bg-purple-100 text-purple-600' :
                                                            u.role === 'verifier' ? 'bg-blue-100 text-blue-600' :
                                                                u.role === 'issuer' ? 'bg-emerald-100 text-emerald-600' :
                                                                    'bg-slate-100 text-slate-500'
                                                        }
                                                    `}>
                                                        {u.role}
                                                    </span>
                                                </td>
                                                <td className="p-4">
                                                    <div className="flex gap-1 flex-wrap">
                                                        {['user', 'issuer', 'verifier', 'admin'].map(role => (
                                                            <button
                                                                key={role}
                                                                onClick={() => updateRole(u._id, u.walletAddress, role)}
                                                                disabled={u.role === role || actionLoading === u._id}
                                                                className={`px-2 py-1 rounded border text-[10px] font-medium transition-all
                                                                    ${u.role === role
                                                                        ? 'border-transparent bg-slate-200 text-slate-400 cursor-default'
                                                                        : 'border-slate-200 hover:bg-white hover:border-blue-500 text-slate-600 bg-white shadow-sm'
                                                                    }
                                                                `}
                                                            >
                                                                {role.slice(0, 3).toUpperCase()}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* Issuance Panel */}
                    <div className="space-y-8">
                        <h2 className="text-xl font-bold text-slate-800">Issue Carbon Credits</h2>
                        <div className="backdrop-blur-md bg-white/40 border border-white/50 rounded-2xl p-6 shadow-xl">
                            <form onSubmit={handleIssueCredits} className="space-y-4">
                                <div>
                                    <label className="text-xs uppercase text-slate-400 font-bold mb-1 block">Recipient Address</label>
                                    <input required type="text" className="w-full bg-white border border-slate-200 rounded-lg p-3 text-sm text-slate-900 focus:border-emerald-500 outline-none transition-colors"
                                        value={issueData.to} onChange={e => setIssueData({ ...issueData, to: e.target.value })} placeholder="0x..." />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-xs uppercase text-slate-400 font-bold mb-1 block">Quantity</label>
                                        <input required type="number" className="w-full bg-white border border-slate-200 rounded-lg p-3 text-sm text-slate-900 focus:border-emerald-500 outline-none transition-colors"
                                            value={issueData.quantity} onChange={e => setIssueData({ ...issueData, quantity: Number(e.target.value) })} />
                                    </div>
                                    <div>
                                        <label className="text-xs uppercase text-slate-400 font-bold mb-1 block">Vintage</label>
                                        <input required type="text" className="w-full bg-white border border-slate-200 rounded-lg p-3 text-sm text-slate-900 focus:border-emerald-500 outline-none transition-colors"
                                            value={issueData.vintage} onChange={e => setIssueData({ ...issueData, vintage: e.target.value })} />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs uppercase text-slate-400 font-bold mb-1 block">Project ID</label>
                                    <input required type="text" className="w-full bg-white border border-slate-200 rounded-lg p-3 text-sm text-slate-900 focus:border-emerald-500 outline-none transition-colors"
                                        value={issueData.projectId} onChange={e => setIssueData({ ...issueData, projectId: e.target.value })} />
                                </div>
                                <div>
                                    <label className="text-xs uppercase text-slate-400 font-bold mb-1 block">Metadata URI</label>
                                    <input type="text" className="w-full bg-white border border-slate-200 rounded-lg p-3 text-sm text-slate-900 focus:border-emerald-500 outline-none transition-colors"
                                        value={issueData.metadataURI} onChange={e => setIssueData({ ...issueData, metadataURI: e.target.value })} />
                                </div>

                                <button disabled={!!actionLoading} type="submit" className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full font-bold flex justify-center items-center gap-2 shadow-lg shadow-emerald-100 transition-all hover:-translate-y-0.5">
                                    {actionLoading === 'issue' ? 'Minting...' : <><Send className="w-4 h-4" /> Mint Credits</>}
                                </button>
                            </form>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Admin;
