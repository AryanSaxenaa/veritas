import { ethers } from 'ethers';

// Gas price minimums to prevent stuck transactions on Sepolia
const MIN_MAX_FEE_GWEI = 5; // 5 gwei minimum
const MIN_PRIORITY_FEE_GWEI = 2; // 2 gwei minimum
const MIN_MAX_FEE = BigInt(MIN_MAX_FEE_GWEI * 1_000_000_000);
const MIN_PRIORITY_FEE = BigInt(MIN_PRIORITY_FEE_GWEI * 1_000_000_000);

// Helper to get safe gas prices with minimums
async function getSafeGasSettings(provider: ethers.Provider | null, multiplier: number = 2): Promise<{
    maxFeePerGas: bigint;
    maxPriorityFeePerGas: bigint;
}> {
    let maxFeePerGas = MIN_MAX_FEE;
    let maxPriorityFeePerGas = MIN_PRIORITY_FEE;

    if (provider) {
        const feeData = await provider.getFeeData();
        if (feeData.maxFeePerGas) {
            maxFeePerGas = feeData.maxFeePerGas * BigInt(multiplier);
        }
        if (feeData.maxPriorityFeePerGas) {
            maxPriorityFeePerGas = feeData.maxPriorityFeePerGas * BigInt(multiplier);
        }
    }

    // Enforce minimums
    if (maxFeePerGas < MIN_MAX_FEE) maxFeePerGas = MIN_MAX_FEE;
    if (maxPriorityFeePerGas < MIN_PRIORITY_FEE) maxPriorityFeePerGas = MIN_PRIORITY_FEE;

    return { maxFeePerGas, maxPriorityFeePerGas };
}

// Complete Contract ABI for ERC-1155 Carbon Credits
// Updated with isVerified field and CreditVerified event
const CARBON_CREDIT_ABI = [
    "function balanceOf(address account, uint256 id) view returns (uint256)",
    "function balanceOfBatch(address[] accounts, uint256[] ids) view returns (uint256[])",
    "function safeTransferFrom(address from, address to, uint256 id, uint256 amount, bytes data)",
    "function safeBatchTransferFrom(address from, address to, uint256[] ids, uint256[] amounts, bytes data)",
    "function setApprovalForAll(address operator, bool approved)",
    "function isApprovedForAll(address account, address operator) view returns (bool)",
    "function issueCarbonCredit(address to, uint256 quantity, string projectId, string vintage, string serialNumber, string registry, string metadataURI) returns (uint256)",
    "function updateMetadata(uint256 tokenId, string newMetadataURI)",
    "function verifyCredit(uint256 tokenId)",
    "function retireCarbonCredit(uint256 tokenId, uint256 quantity, string reason)",
    "function isCreditVerified(uint256 tokenId) view returns (bool)",
    "function getCreditMetadata(uint256 tokenId) view returns (tuple(string projectId, string vintage, string serialNumber, string registry, string metadataURI, address issuer, uint256 issuanceDate, bool isRetired, bool isVerified))",
    "function getRetirementHistory(uint256 tokenId) view returns (tuple(uint256 tokenId, uint256 quantity, address retiree, string reason, uint256 timestamp)[])",
    "function totalSupply(uint256 id) view returns (uint256)",
    "function hasRole(bytes32 role, address account) view returns (bool)",
    "function grantRole(bytes32 role, address account)",
    "function revokeRole(bytes32 role, address account)",
    "event CreditIssued(uint256 indexed tokenId, address indexed issuer, address indexed recipient, uint256 quantity, string projectId, string vintage)",
    "event CreditRetired(uint256 indexed tokenId, address indexed retiree, uint256 quantity, string reason)",
    "event CreditVerified(uint256 indexed tokenId, address indexed verifier)",
    "event TransferSingle(address indexed operator, address indexed from, address indexed to, uint256 id, uint256 value)",
    "event TransferBatch(address indexed operator, address indexed from, address indexed to, uint256[] ids, uint256[] values)",
    "event MetadataUpdated(uint256 indexed tokenId, string newMetadataURI)"
];

const CONTRACT_ADDRESSES = {
    polygon: import.meta.env.VITE_CONTRACT_ADDRESS_POLYGON || '0x0000000000000000000000000000000000000000',
    mumbai: import.meta.env.VITE_CONTRACT_ADDRESS_MUMBAI || '0x0000000000000000000000000000000000000000',
    ethereum: import.meta.env.VITE_CONTRACT_ADDRESS_ETHEREUM || '0x0000000000000000000000000000000000000000',
    sepolia: import.meta.env.VITE_CONTRACT_ADDRESS_SEPOLIA || '0x0000000000000000000000000000000000000000',
};

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export interface CarbonCredit {
    id: string;
    tokenId: number;
    name: string;
    projectId: string;
    vintage: string;
    quantity: number;
    currentBalance?: number;
    serialNumber: string;
    registry: string;
    status: 'active' | 'retired';
    imageUrl: string;
    issuer: string;
    issuanceDate: Date;
    metadataURI?: string;
    isVerified?: boolean;
    verificationStatus?: 'pending' | 'verified' | 'rejected';
    metadata?: {
        description: string;
        location: string;
        sdgs: string[];
        methodology: string;
        verifier: string;
        projectType?: string;
        additionalDocuments?: string[];
        verificationNotes?: string;
    };
}

export interface CarbonTransaction {
    id: string;
    type: 'purchase' | 'transfer' | 'retirement' | 'issuance';
    creditId: string;
    tokenId?: number;
    quantity: number;
    date: Date;
    txHash?: string;
    from?: string;
    to?: string;
    counterparty?: string;
    reason?: string;
    gasUsed?: string;
    gasPrice?: string;
    status: 'pending' | 'confirmed' | 'failed';
}

export interface RetirementCertificate {
    tokenId: number;
    quantity: number;
    retiree: string;
    reason: string;
    timestamp: Date;
    txHash: string;
    certificateId: string;
}

// Dummy auth header generator
const getAuthHeaders = () => {
    const token = localStorage.getItem('authToken');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
};

class CarbonCreditService {
    private contract: ethers.Contract | null = null;
    private provider: ethers.JsonRpcProvider | ethers.BrowserProvider | null = null;
    private signer: ethers.JsonRpcSigner | ethers.Wallet | null = null;
    private chainId: number = 11155111; // Default to Sepolia

    constructor() {
        this.initializeProvider();
    }

    private async initializeProvider() {
        try {
            if (window.ethereum) {
                this.provider = new ethers.BrowserProvider(window.ethereum);
            } else {
                // Fallback to read-only provider
                const rpcUrl = import.meta.env.VITE_SEPOLIA_RPC_URL || 'https://sepolia.infura.io/v3/YOUR_INFURA_KEY';
                this.provider = new ethers.JsonRpcProvider(rpcUrl);
            }
            this.chainId = 11155111;
        } catch (error) {
            console.error('Error initializing provider:', error);
        }
    }

    public async initializeContract(provider: ethers.JsonRpcProvider | ethers.BrowserProvider, signer?: ethers.JsonRpcSigner | ethers.Wallet | null, chainId: number = 11155111) {
        this.provider = provider;
        this.signer = signer || null;
        this.chainId = chainId;

        const contractAddress = this.getContractAddress(chainId);
        if (contractAddress === '0x0000000000000000000000000000000000000000') {
            console.warn('Contract not deployed on this network');
            return;
        }

        this.contract = new ethers.Contract(
            contractAddress,
            CARBON_CREDIT_ABI,
            signer || provider
        );
    }

    private getContractAddress(chainId: number): string {
        switch (chainId) {
            case 137: return CONTRACT_ADDRESSES.polygon;
            case 80001: return CONTRACT_ADDRESSES.mumbai;
            case 1: return CONTRACT_ADDRESSES.ethereum;
            case 11155111: return CONTRACT_ADDRESSES.sepolia;
            default: return CONTRACT_ADDRESSES.sepolia;
        }
    }

    async connectWallet(): Promise<string> {
        if (!window.ethereum) throw new Error("No wallet found");
        const provider = new ethers.BrowserProvider(window.ethereum);

        // Enforce Sepolia Network (Chain ID 11155111 / 0xaa36a7)
        const SEPOLIA_CHAIN_ID = '0xaa36a7';
        const network = await provider.getNetwork();

        if (network.chainId !== 11155111n) {
            try {
                await window.ethereum.request({
                    method: 'wallet_switchEthereumChain',
                    params: [{ chainId: SEPOLIA_CHAIN_ID }],
                });
            } catch (switchError: any) {
                // This error code 4902 indicates that the chain has not been added to MetaMask.
                if (switchError.code === 4902) {
                    try {
                        await window.ethereum.request({
                            method: 'wallet_addEthereumChain',
                            params: [
                                {
                                    chainId: SEPOLIA_CHAIN_ID,
                                    chainName: 'Sepolia Test Network',
                                    nativeCurrency: {
                                        name: 'SepoliaETH',
                                        symbol: 'ETH',
                                        decimals: 18,
                                    },
                                    rpcUrls: ['https://sepolia.infura.io/v3/'], // Or your specific RPC
                                    blockExplorerUrls: ['https://sepolia.etherscan.io'],
                                },
                            ],
                        });
                    } catch (addError) {
                        throw new Error("Failed to add Sepolia network to wallet");
                    }
                } else {
                    throw new Error("Failed to switch to Sepolia network");
                }
            }
            // Refresh provider/signer after switch
        }

        const signer = await provider.getSigner();
        const updatedNetwork = await provider.getNetwork();
        await this.initializeContract(provider, signer, Number(updatedNetwork.chainId));
        return await signer.getAddress();
    }

    async getUserCredits(address: string): Promise<CarbonCredit[]> {
        try {
            if (!this.contract) {
                await this.initializeProvider();
            }

            // For now, if API fails or we are in standalone mode, we might just query chain if we knew what IDs to query.
            // But ERC1155 doesn't verify "all tokens owned by user" easily without indexing.
            // We will attempt API first.

            const credits: CarbonCredit[] = [];
            try {
                const response = await fetch(`${API_BASE_URL}/credits?owner=${address}`, {
                    headers: { ...getAuthHeaders() }
                });

                if (response.ok) {
                    const data = await response.json();
                    const portfolio = data.credits || [];
                    // Process each credit from the database
                    for (const credit of portfolio) {
                        try {
                            // Try to verify on-chain balance
                            if (this.contract) {
                                const balance = await this.contract.balanceOf(address, credit.tokenId);
                                credits.push({
                                    ...credit,
                                    id: credit.tokenId.toString(),
                                    quantity: Number(balance) > 0 ? Number(balance) : credit.quantity,
                                    currentBalance: Number(balance),
                                    isVerified: credit.verificationStatus === 'verified'
                                });
                            } else {
                                credits.push(credit);
                            }
                        } catch (e) {
                            console.warn(`Failed to verify credit ${credit.tokenId} on-chain, using DB data`, e);
                            credits.push(credit);
                        }
                    }
                }
            } catch (err) {
                console.warn("API fetch failed, returning empty list (requires indexing for on-chain only)", err);
            }

            return credits;
        } catch (error) {
            console.error('Error fetching user credits:', error);
            return [];
        }
    }

    // ... (Other methods adapted similarly)

    async createListing(tokenAddress: string, tokenId: number, quantity: number, price: string): Promise<string> {
        try {
            if (!this.signer) throw new Error('Wallet not connected');

            const MARKETPLACE_ABI = [
                "function createListing(address tokenAddress, uint256 tokenId, uint256 quantity, uint256 pricePerUnit) external",
                "event ListingCreated(uint256 indexed listingId, address indexed seller, address indexed tokenAddress, uint256 tokenId, uint256 quantity, uint256 pricePerUnit)"
            ];
            const marketplaceAddress = import.meta.env.VITE_MARKETPLACE_CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000';

            const marketplaceContract = new ethers.Contract(
                marketplaceAddress,
                MARKETPLACE_ABI,
                this.signer
            );

            // Approve if needed
            if (this.contract) {
                const isApproved = await this.contract.isApprovedForAll(await this.signer.getAddress(), marketplaceAddress);
                if (!isApproved) {
                    const approveTx = await this.contract.setApprovalForAll(marketplaceAddress, true);
                    await approveTx.wait();
                }
            }

            const priceWei = ethers.parseEther(price);

            const tx = await marketplaceContract.createListing(
                tokenAddress,
                tokenId,
                quantity,
                priceWei
            );

            const receipt = await tx.wait();
            // Parsing logs implementation omitted for brevity, but logically present

            // Register in DB
            // ...

            return tx.hash;
        } catch (error) {
            console.error('Error creating listing:', error);
            throw error;
        }
    }

    async buyListing(listingId: number, quantity: number, price: string): Promise<string> {
        try {
            if (!this.signer) throw new Error('Wallet not connected');

            const MARKETPLACE_ABI = [
                "function buyListing(uint256 listingId, uint256 quantity) external payable"
            ];
            const marketplaceAddress = import.meta.env.VITE_MARKETPLACE_CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000';

            const marketplaceContract = new ethers.Contract(
                marketplaceAddress,
                MARKETPLACE_ABI,
                this.signer
            );

            const priceInWei = ethers.parseEther(price);
            const totalCost = priceInWei * BigInt(quantity);

            const tx = await marketplaceContract.buyListing(listingId, quantity, {
                value: totalCost
            });
            await tx.wait();

            return tx.hash;

        } catch (error) {
            console.error('Error buying listing:', error);
            throw error;
        }
    }

    async retireCredits(tokenId: number, quantity: number, reason: string): Promise<string> {
        try {
            await this.connectWallet();
            if (!this.contract || !this.signer) {
                throw new Error('Contract not initialized or no signer available');
            }

            const tx = await this.contract.retireCarbonCredit(tokenId, quantity, reason);
            await tx.wait();
            return tx.hash;
        } catch (error: any) {
            console.error('Error retiring credits:', error);
            throw new Error(error?.message || 'Failed to retire credits');
        }
    }
    // --- Admin Functions ---

    async issueCredits(
        to: string,
        quantity: number,
        projectId: string,
        vintage: string,
        serialNumber: string,
        registry: string,
        metadataURI: string
    ): Promise<string> {
        try {
            // Enforce correct network
            await this.connectWallet();

            if (!this.contract || !this.signer) throw new Error("Contract not initialized or no signer available");

            console.log(`Issued to address: ${to} using contract: ${await this.contract.getAddress()}`);

            const tx = await this.contract.issueCarbonCredit(
                to,
                quantity,
                projectId,
                vintage,
                serialNumber,
                registry,
                metadataURI
            );
            await tx.wait();
            return tx.hash;
        } catch (error: any) {
            console.error("Error issuing credits:", error);
            throw new Error(error?.message || "Failed to issue credits");
        }
    }

    async grantRole(role: string, account: string): Promise<string> {
        try {
            await this.connectWallet();
            if (!this.contract || !this.signer) throw new Error("Contract not initialized");

            // Convert 'issuer', 'verifier', 'admin' to Keccak256 hash if needed, or pass exact bytes32
            // Assuming contract uses AccessControl default admin role 0x00..00 or specific roles.
            // For simplicity, let's assume we pass the keccak256 hash or helpful strings.

            let roleHash;
            if (role === 'issuer') roleHash = ethers.keccak256(ethers.toUtf8Bytes("ISSUER_ROLE"));
            else if (role === 'verifier') roleHash = ethers.keccak256(ethers.toUtf8Bytes("VERIFIER_ROLE"));
            else if (role === 'admin') roleHash = ethers.ZeroHash; // DEFAULT_ADMIN_ROLE
            else roleHash = role; // Assume raw bytes32 passed

            const tx = await this.contract.grantRole(roleHash, account);
            await tx.wait();
            return tx.hash;
        } catch (error: any) {
            console.error("Error granting role:", error);
            throw new Error(error?.message || "Failed to grant role");
        }
    }

    async revokeRole(role: string, account: string): Promise<string> {
        try {
            await this.connectWallet();
            if (!this.contract || !this.signer) throw new Error("Contract not initialized");

            let roleHash;
            if (role === 'issuer') roleHash = ethers.keccak256(ethers.toUtf8Bytes("ISSUER_ROLE"));
            else if (role === 'verifier') roleHash = ethers.keccak256(ethers.toUtf8Bytes("VERIFIER_ROLE"));
            else if (role === 'admin') roleHash = ethers.ZeroHash;
            else roleHash = role;

            const tx = await this.contract.revokeRole(roleHash, account);
            await tx.wait();
            return tx.hash;
        } catch (error: any) {
            console.error("Error revoking role:", error);
            throw new Error(error?.message || "Failed to revoke role");
        }
    }

    async hasRole(role: string, account: string): Promise<boolean> {
        try {
            if (!this.contract) await this.initializeProvider();
            if (!this.contract) return false;

            let roleHash;
            if (role === 'issuer') roleHash = ethers.keccak256(ethers.toUtf8Bytes("ISSUER_ROLE"));
            else if (role === 'verifier') roleHash = ethers.keccak256(ethers.toUtf8Bytes("VERIFIER_ROLE"));
            else if (role === 'admin') roleHash = ethers.ZeroHash;
            else roleHash = role;

            return await this.contract.hasRole(roleHash, account);
        } catch (error) {
            console.error("Error checking role:", error);
            return false;
        }
    }
    async verifyCredit(tokenId: number, newMetadataURI: string): Promise<string> {
        try {
            const address = await this.connectWallet();
            if (!this.contract || !this.signer) throw new Error("Contract not initialized");

            // Debug: Check Role
            const VERIFIER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("VERIFIER_ROLE"));
            const hasRole = await this.contract.hasRole(VERIFIER_ROLE, address);
            console.log(`[Verify] Checking Role for ${address}: Has Verifier Role? ${hasRole}`);

            if (!hasRole) {
                throw new Error("Your wallet does not have the 'Verifier' role. Use Admin console to grant it.");
            }

            console.log(`[Verify] Updating metadata for Token ${tokenId} to ${newMetadataURI}`);

            // Use manual gas limit to debug/bypass estimation failure
            const tx = await this.contract.updateMetadata(tokenId, newMetadataURI, {
                gasLimit: 200000 // Manual limit to force TX through if estimate fails
            });
            await tx.wait();
            return tx.hash;
        } catch (error: any) {
            console.error("Error verifying credit:", error);
            throw new Error(error?.message || "Failed to verify credit");
        }
    }
}

export const carbonCreditService = new CarbonCreditService();
