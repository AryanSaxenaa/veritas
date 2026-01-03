const { ethers } = require('ethers');
const Credit = require('../models/Credit');
const Listing = require('../models/Listing');

// Minimal ABIs for Events - Updated with isVerified field and CreditVerified event
const CREDIT_ABI = [
    "event CreditIssued(uint256 indexed tokenId, address indexed issuer, address indexed recipient, uint256 quantity, string projectId, string vintage)",
    "event CreditRetired(uint256 indexed tokenId, address indexed retiree, uint256 quantity, string reason)",
    "event CreditVerified(uint256 indexed tokenId, address indexed verifier)",
    "event TransferSingle(address indexed operator, address indexed from, address indexed to, uint256 id, uint256 value)",
    "event MetadataUpdated(uint256 indexed tokenId, string newMetadataURI)",
    "function uri(uint256 id) view returns (string)",
    "function getCreditMetadata(uint256 tokenId) view returns (tuple(string projectId, string vintage, string serialNumber, string registry, string metadataURI, address issuer, uint256 issuanceDate, bool isRetired, bool isVerified))"
];

const MARKETPLACE_ABI = [
    "event ListingCreated(uint256 indexed listingId, address indexed seller, address indexed tokenAddress, uint256 tokenId, uint256 quantity, uint256 pricePerUnit)",
    "event ListingSold(uint256 indexed listingId, address indexed buyer, uint256 quantity, uint256 totalPrice)",
    "event ListingCancelled(uint256 indexed listingId)"
];

// Process historical CreditIssued events
async function processHistoricalEvents(creditContract, provider) {
    console.log("📜 Processing historical events...");
    try {
        // Get current block and go back only 10 blocks (Alchemy free tier limit)
        const currentBlock = await provider.getBlockNumber();
        const fromBlock = Math.max(0, currentBlock - 10);

        // Query historical CreditIssued events
        const issuedFilter = creditContract.filters.CreditIssued();
        const issuedEvents = await creditContract.queryFilter(issuedFilter, fromBlock, currentBlock);
        console.log(`Found ${issuedEvents.length} historical CreditIssued events`);

        for (const event of issuedEvents) {
            try {
                const [tokenId, issuer, recipient, quantity, projectId, vintage] = event.args;
                const metadata = await creditContract.getCreditMetadata(tokenId);
                
                await Credit.findOneAndUpdate(
                    { tokenId: Number(tokenId), owner: recipient.toLowerCase() },
                    {
                        tokenId: Number(tokenId),
                        owner: recipient.toLowerCase(),
                        quantity: Number(quantity),
                        projectId: projectId,
                        vintage: vintage,
                        serialNumber: metadata.serialNumber,
                        registry: metadata.registry,
                        metadataURI: metadata.metadataURI,
                        isRetired: metadata.isRetired,
                        isVerified: metadata.isVerified || false
                    },
                    { upsert: true, new: true }
                );
            } catch (err) {
                console.error(`Error processing historical issuance:`, err.message);
            }
        }

        // Query historical MetadataUpdated events (verification)
        const metadataFilter = creditContract.filters.MetadataUpdated();
        const metadataEvents = await creditContract.queryFilter(metadataFilter, fromBlock, currentBlock);
        console.log(`Found ${metadataEvents.length} historical MetadataUpdated events`);

        for (const event of metadataEvents) {
            try {
                const [tokenId, newMetadataURI] = event.args;
                await Credit.updateMany(
                    { tokenId: Number(tokenId) },
                    { metadataURI: newMetadataURI, isVerified: true }
                );
            } catch (err) {
                console.error(`Error processing historical metadata update:`, err.message);
            }
        }

        console.log("✅ Historical events processed");
    } catch (err) {
        console.error("⚠️ Historical events processing limited (free tier):", err.message);
        console.log("📡 Real-time event listening is still active.");
    }
}

async function startIndexer() {
    console.log("🔗 Starting Blockchain Indexer...");

    if (!process.env.SEPOLIA_RPC_URL || !process.env.CONTRACT_ADDRESS) {
        console.error("❌ Missing Blockchain Config (RPC or Addresses). Indexer paused.");
        return;
    }

    const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);

    // Carbon Credit Contract
    const creditContract = new ethers.Contract(
        process.env.CONTRACT_ADDRESS,
        CREDIT_ABI,
        provider
    );

    // Marketplace Contract
    const marketplaceAddress = process.env.MARKETPLACE_CONTRACT_ADDRESS || "0x5E7076A4afaB7169FE5d9AC84fFD977E4c4278AC";
    const marketplaceContract = new ethers.Contract(
        marketplaceAddress,
        MARKETPLACE_ABI,
        provider
    );

    // Process historical events first
    await processHistoricalEvents(creditContract, provider);

    // --- CREDIT EVENTS ---

    // 1. Credit Issued
    creditContract.on("CreditIssued", async (tokenId, issuer, recipient, quantity, projectId, vintage, event) => {
        console.log(`[Indexer] Credit Issued: ID ${tokenId} to ${recipient}`);
        try {
            // Fetch full metadata from the contract
            const metadata = await creditContract.getCreditMetadata(tokenId);

            // Use compound key: tokenId + owner (ERC-1155 supports multiple owners)
            await Credit.findOneAndUpdate(
                { tokenId: Number(tokenId), owner: recipient.toLowerCase() },
                {
                    tokenId: Number(tokenId),
                    owner: recipient.toLowerCase(),
                    quantity: Number(quantity),
                    projectId: projectId,
                    vintage: vintage,
                    serialNumber: metadata.serialNumber,
                    registry: metadata.registry,
                    metadataURI: metadata.metadataURI,
                    isRetired: false,
                    isVerified: false // Needs explicit verification step via updateMetadata
                },
                { upsert: true, new: true }
            );
            console.log(`✅ Credit ${tokenId} indexed for owner ${recipient}`);
        } catch (err) {
            console.error("Error indexing issuance:", err);
        }
    });

    // 2. Transfer Single (Covers normal transfers)
    creditContract.on("TransferSingle", async (operator, from, to, id, value, event) => {
        console.log(`[Indexer] Transfer: ID ${id} from ${from} to ${to}`);
        try {
            // If minting (from 0x0), CreditIssued handles creation. We rely on that for metadata.
            // If burning (to 0x0), CreditRetired handles it.
            // This is for P2P transfers.

            if (from === ethers.ZeroAddress || to === ethers.ZeroAddress) return;

            // In ERC1155, balances are per user. 
            // MongoDB 'Credit' model is somewhat simplified (Single Doc per Token ID ?? Or Doc per User/Token pair?)
            // The current Schema looks like: { tokenId, owner, quantity ... }
            // If it's 1155, multiple people can own shares of TokenID X.
            // The Schema `tokenId: { unique: true }` implies Non-Fungible or Single-Owner logic!
            // WAIT. ERC1155 allows shared ownership. 
            // If the Schema enforces unique tokenId, IT IS WRONG for ERC1155 fractional ownership if we simply update 'owner'.
            // However, for this MVP, the user might be trading the *whole* batch or distinct IDs.
            // Let's assume for now we just track the "current owner" if it's a unique NFT-like usage, 
            // OR we need to update the Schema to be { tokenId, owner } compound key.
            // Given the Schema `unique: true` on tokenId, I will update that first.
            // BUT, changing schema requires migration. 
            // Let's assume we update the logic to support "Current Owner" or handle split?
            // For MVP: If I sell 50 of 100, now 2 people own it.
            // The Schema needs to be fixed to allow multiple docs for same TokenID but different owners.

            // FIX: I will update the Schema first to be correct.

            // (Skipping Schema edit in this file, will do in next tool call. Assuming logic below is for Multi-Doc)

            // Decrement Sender
            const senderDoc = await Credit.findOne({ tokenId: Number(id), owner: from.toLowerCase() });
            if (senderDoc) {
                if (senderDoc.quantity > Number(value)) {
                    senderDoc.quantity -= Number(value);
                    await senderDoc.save();
                } else {
                    await Credit.deleteOne({ _id: senderDoc._id }); // Sold all
                }
            }

            // Increment Recipient
            await Credit.findOneAndUpdate(
                { tokenId: Number(id), owner: to.toLowerCase() },
                {
                    $inc: { quantity: Number(value) },
                    // Set other fields if creating new doc (needs `setOnInsert` equivalent)
                    $setOnInsert: {
                        projectId: senderDoc?.projectId || "Unknown",
                        vintage: senderDoc?.vintage || "Unknown",
                        // ... carry over metadata
                    }
                },
                { upsert: true, new: true }
            );

            console.log(`✅ Transfer ${id} indexed.`);

        } catch (err) {
            console.error("Error indexing transfer:", err);
        }
    });

    // 3. Credit Retired
    creditContract.on("CreditRetired", async (tokenId, retiree, quantity, reason, event) => {
        console.log(`[Indexer] Retired: ID ${tokenId} by ${retiree}`);
        try {
            // Update the owner's holding to be retired? 
            // Or just decrement active quantity and maybe track retirement elsewhere?

            // The Schema has `isRetired`. 
            // If partial retirement?
            // Ideally we split the doc.

            // 1. Find Owner Doc
            const ownerDoc = await Credit.findOne({ tokenId: Number(tokenId), owner: retiree.toLowerCase() });
            if (ownerDoc) {
                // If total retirement
                if (Number(quantity) >= ownerDoc.quantity) {
                    ownerDoc.isRetired = true;
                    ownerDoc.quantity = Number(quantity); // Ensure exact
                    await ownerDoc.save();
                } else {
                    // Partial: Reduce active, Create new "Retired" doc?
                    ownerDoc.quantity -= Number(quantity);
                    await ownerDoc.save();

                    // Create retired receipt doc
                    await Credit.create({
                        tokenId: Number(tokenId),
                        owner: retiree.toLowerCase(),
                        quantity: Number(quantity),
                        projectId: ownerDoc.projectId,
                        vintage: ownerDoc.vintage,
                        isRetired: true,
                        //...
                    });
                }
            }
            console.log(`✅ Retirement ${tokenId} indexed.`);
        } catch (err) {
            console.error("Failed to index retirement:", err);
        }
    });

    // --- MARKETPLACE EVENTS ---

    // 4. Listing Created
    marketplaceContract.on("ListingCreated", async (listingId, seller, tokenAddress, tokenId, quantity, pricePerUnit, event) => {
        console.log(`[Indexer] Listing Created: ${listingId}`);
        try {
            // Create Listing Doc
            // Note: We might want credit metadata.
            const creditDoc = await Credit.findOne({ tokenId: Number(tokenId) });

            await Listing.findOneAndUpdate(
                { listingId: Number(listingId) },
                {
                    listingId: Number(listingId),
                    tokenId: Number(tokenId),
                    seller: seller.toLowerCase(),
                    quantity: Number(quantity),
                    price: ethers.formatEther(pricePerUnit), // Store as ETH string
                    active: true,
                    metadata: creditDoc ? creditDoc.toObject() : {}
                },
                { upsert: true }
            );
            console.log(`✅ Listing ${listingId} indexed.`);
        } catch (err) {
            console.error("Error indexing listing:", err);
        }
    });

    // 5. Listing Sold
    marketplaceContract.on("ListingSold", async (listingId, buyer, quantity, totalPrice, event) => {
        console.log(`[Indexer] Listing Sold: ${listingId}`);
        try {
            const listing = await Listing.findOne({ listingId: Number(listingId) });
            if (listing) {
                if (listing.quantity <= Number(quantity)) {
                    listing.active = false;
                    listing.quantity = 0;
                } else {
                    listing.quantity -= Number(quantity);
                }
                await listing.save();
            }
            console.log(`✅ Sale ${listingId} indexed.`);
        } catch (err) {
            console.error("Error indexing sale:", err);
        }
    });

    // 6. Metadata Updated (Verification or Adjustment)
    // When a verifier updates metadata, the credit is considered verified.
    // This updates ALL credit documents for that tokenId (all owners benefit from verification)
    creditContract.on("MetadataUpdated", async (tokenId, newMetadataURI, event) => {
        console.log(`[Indexer] Metadata Updated: ID ${tokenId}`);
        try {
            // Update ALL documents with this tokenId (all owners)
            const result = await Credit.updateMany(
                { tokenId: Number(tokenId) },
                {
                    metadataURI: newMetadataURI,
                    isVerified: true
                }
            );
            console.log(`✅ Metadata/Verification for Token ${tokenId} indexed. Updated ${result.modifiedCount} documents.`);
        } catch (err) {
            console.error("Error indexing metadata update:", err);
        }
    });

    // 7. Credit Verified (New explicit verification event)
    creditContract.on("CreditVerified", async (tokenId, verifier, event) => {
        console.log(`[Indexer] Credit Verified: ID ${tokenId} by ${verifier}`);
        try {
            // Update ALL documents with this tokenId
            const result = await Credit.updateMany(
                { tokenId: Number(tokenId) },
                { isVerified: true }
            );
            console.log(`✅ Credit ${tokenId} verified. Updated ${result.modifiedCount} documents.`);
        } catch (err) {
            console.error("Error indexing credit verification:", err);
        }
    });

    console.log("🚀 Indexer is listening for blockchain events...");
}

module.exports = startIndexer;
