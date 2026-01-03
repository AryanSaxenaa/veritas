import { ethers } from "hardhat";

async function main() {
    console.log("----------------------------------------------------");
    console.log("🚀 Deploying CarbonCredit Contract...");
    console.log("----------------------------------------------------");

    // Default Base URI for metadata
    const baseURI = "https://api.veritas.io/metadata/";

    const CarbonCredit = await ethers.getContractFactory("CarbonCredit");
    const carbonCredit = await CarbonCredit.deploy(baseURI);

    console.log("Deploying transaction sent, waiting for confirmation...");
    await carbonCredit.waitForDeployment();
    const address = await carbonCredit.getAddress();

    console.log("✅ CarbonCredit Deployed Successfully!");
    console.log("📍 Contract Address:", address);
    console.log("----------------------------------------------------");
    console.log("⚠️  IMPORTANT: UPDATE YOUR .env FILE WITH THIS ADDRESS!");
    console.log(`VITE_CONTRACT_ADDRESS_SEPOLIA=${address}`);
    console.log("----------------------------------------------------");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
