/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_API_URL: string
    readonly VITE_SEPOLIA_RPC_URL: string
    readonly VITE_CONTRACT_ADDRESS_SEPOLIA: string
    readonly VITE_CONTRACT_ADDRESS_POLYGON: string
    readonly VITE_MARKETPLACE_CONTRACT_ADDRESS: string
    // more env variables...
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}

interface Window {
    ethereum: any;
}
