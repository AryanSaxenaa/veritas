const { ethers } = require("ethers");
require("dotenv").config();

async function grantRoles() {
    const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
    
    console.log("Deployer Wallet:", wallet.address);
    
    const CONTRACT_ADDRESS = "0xc5320DF1BF249E1092b0705c49CAcf588DfBBa1A";
    const TARGET_WALLET = "0xA6D865afe01a2B17923b7ABaB4F51d43134fC4b8";
    
    const ABI = [
        "function grantRole(bytes32 role, address account)",
        "function hasRole(bytes32 role, address account) view returns (bool)",
        "function DEFAULT_ADMIN_ROLE() view returns (bytes32)",
        "function ISSUER_ROLE() view returns (bytes32)",
        "function VERIFIER_ROLE() view returns (bytes32)"
    ];
    
    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, wallet);
    
    // Get role hashes
    const ADMIN_ROLE = await contract.DEFAULT_ADMIN_ROLE();
    const ISSUER_ROLE = await contract.ISSUER_ROLE();
    const VERIFIER_ROLE = await contract.VERIFIER_ROLE();
    
    console.log("\nGranting roles to:", TARGET_WALLET);
    
    // Check and grant ADMIN role
    if (!(await contract.hasRole(ADMIN_ROLE, TARGET_WALLET))) {
        console.log("Granting ADMIN role...");
        const tx1 = await contract.grantRole(ADMIN_ROLE, TARGET_WALLET);
        await tx1.wait();
        console.log("✅ ADMIN role granted");
    } else {
        console.log("✅ Already has ADMIN role");
    }
    
    // Check and grant ISSUER role
    if (!(await contract.hasRole(ISSUER_ROLE, TARGET_WALLET))) {
        console.log("Granting ISSUER role...");
        const tx2 = await contract.grantRole(ISSUER_ROLE, TARGET_WALLET);
        await tx2.wait();
        console.log("✅ ISSUER role granted");
    } else {
        console.log("✅ Already has ISSUER role");
    }
    
    // Check and grant VERIFIER role
    if (!(await contract.hasRole(VERIFIER_ROLE, TARGET_WALLET))) {
        console.log("Granting VERIFIER role...");
        const tx3 = await contract.grantRole(VERIFIER_ROLE, TARGET_WALLET);
        await tx3.wait();
        console.log("✅ VERIFIER role granted");
    } else {
        console.log("✅ Already has VERIFIER role");
    }
    
    console.log("\n🎉 All roles granted successfully!");
    console.log("You can now issue/verify credits with wallet:", TARGET_WALLET);
}

grantRoles().catch(console.error);
