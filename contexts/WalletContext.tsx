import React, { createContext, useContext, useState, useEffect } from 'react';
import { carbonCreditService } from '../lib/blockchain';
import { ethers } from 'ethers';

interface WalletContextType {
    address: string | null;
    isConnecting: boolean;
    error: string | null;
    connect: () => Promise<void>;
    disconnect: () => void;
}

const WalletContext = createContext<WalletContextType>({
    address: null,
    isConnecting: false,
    error: null,
    connect: async () => {},
    disconnect: () => {},
});

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [address, setAddress] = useState<string | null>(null);
    const [isConnecting, setIsConnecting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const connect = async () => {
        setIsConnecting(true);
        setError(null);
        try {
            // Always request account selection from MetaMask
            if (window.ethereum) {
                await window.ethereum.request({
                    method: 'wallet_requestPermissions',
                    params: [{ eth_accounts: {} }]
                });
            }
            
            const addr = await carbonCreditService.connectWallet();
            setAddress(addr);
            localStorage.setItem('walletConnected', 'true');
            localStorage.setItem('walletAddress', addr);
        } catch (err: any) {
            console.error(err);
            setError(err.message || 'Failed to connect wallet');
        } finally {
            setIsConnecting(false);
        }
    };

    const disconnect = () => {
        setAddress(null);
        localStorage.removeItem('walletConnected');
        localStorage.removeItem('walletAddress');
    };

    useEffect(() => {
        const wasConnected = localStorage.getItem('walletConnected') === 'true';
        
        const checkConnection = async () => {
            if (window.ethereum && wasConnected) {
                try {
                    const provider = new ethers.BrowserProvider(window.ethereum);
                    const accounts = await provider.listAccounts();
                    if (accounts.length > 0) {
                        const addr = accounts[0].address;
                        setAddress(addr);
                        carbonCreditService.initializeContract(provider, await provider.getSigner());
                    }
                } catch (err) {
                    console.error('Auto-reconnect failed:', err);
                    localStorage.removeItem('walletConnected');
                }
            }
        };

        checkConnection();

        // Listen for account changes in MetaMask
        if (window.ethereum) {
            const handleAccountsChanged = (accounts: string[]) => {
                if (accounts.length > 0) {
                    setAddress(accounts[0]);
                    localStorage.setItem('walletAddress', accounts[0]);
                } else {
                    disconnect();
                }
            };

            window.ethereum.on('accountsChanged', handleAccountsChanged);

            return () => {
                window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
            };
        }
    }, []);

    return (
        <WalletContext.Provider value={{ address, isConnecting, error, connect, disconnect }}>
            {children}
        </WalletContext.Provider>
    );
};

export const useWallet = () => useContext(WalletContext);
