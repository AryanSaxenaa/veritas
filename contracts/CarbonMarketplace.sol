// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import "@openzeppelin/contracts/token/ERC1155/utils/ERC1155Holder.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface ICarbonCredit {
    function isCreditVerified(uint256 tokenId) external view returns (bool);
}

/**
 * @title CarbonMarketplace
 * @dev Marketplace for trading ERC-1155 Carbon Credits
 */
contract CarbonMarketplace is ERC1155Holder, ReentrancyGuard {
    uint256 private _listingIdCounter;

    struct Listing {
        uint256 listingId;
        address seller;
        address tokenAddress;
        uint256 tokenId;
        uint256 quantity;
        uint256 pricePerUnit; // In wei
        bool isActive;
    }

    mapping(uint256 => Listing) public listings;

    event ListingCreated(
        uint256 indexed listingId,
        address indexed seller,
        address indexed tokenAddress,
        uint256 tokenId,
        uint256 quantity,
        uint256 pricePerUnit
    );

    event ListingCancelled(uint256 indexed listingId);

    event ListingSold(
        uint256 indexed listingId,
        address indexed buyer,
        uint256 quantity,
        uint256 totalPrice
    );

    function createListing(
        address tokenAddress,
        uint256 tokenId,
        uint256 quantity,
        uint256 pricePerUnit
    ) external nonReentrant returns (uint256) {
        require(quantity > 0, "Quantity must be > 0");
        require(pricePerUnit > 0, "Price must be > 0");

        // Verify credit is verified
        try ICarbonCredit(tokenAddress).isCreditVerified(tokenId) returns (bool verified) {
            require(verified, "Credit not verified");
        } catch {
            // Ignore if contract doesn't support isCreditVerified (e.g. not our token)
            // Or revert? User said "they should not be listed if not verified"
            // Assuming we only trade our tokens or compliant ones.
            revert("Token contract does not support verification check");
        }

        IERC1155 token = IERC1155(tokenAddress);
        require(
            token.balanceOf(msg.sender, tokenId) >= quantity,
            "Insufficient balance"
        );
        require(
            token.isApprovedForAll(msg.sender, address(this)),
            "Marketplace not approved"
        );

        // Transfer tokens to marketplace
        token.safeTransferFrom(msg.sender, address(this), tokenId, quantity, "");

        uint256 listingId = _listingIdCounter;
        _listingIdCounter++;

        listings[listingId] = Listing({
            listingId: listingId,
            seller: msg.sender,
            tokenAddress: tokenAddress,
            tokenId: tokenId,
            quantity: quantity,
            pricePerUnit: pricePerUnit,
            isActive: true
        });

        emit ListingCreated(
            listingId,
            msg.sender,
            tokenAddress,
            tokenId,
            quantity,
            pricePerUnit
        );

        return listingId;
    }

    function cancelListing(uint256 listingId) external nonReentrant {
        Listing storage listing = listings[listingId];
        require(listing.isActive, "Listing not active");
        require(listing.seller == msg.sender, "Not the seller");

        listing.isActive = false;

        // Return tokens to seller
        IERC1155(listing.tokenAddress).safeTransferFrom(
            address(this),
            msg.sender,
            listing.tokenId,
            listing.quantity,
            ""
        );

        emit ListingCancelled(listingId);
    }

    function buyListing(uint256 listingId, uint256 quantityToBuy) external payable nonReentrant {
        Listing storage listing = listings[listingId];
        require(listing.isActive, "Listing not active");
        require(quantityToBuy > 0 && quantityToBuy <= listing.quantity, "Invalid quantity");

        uint256 totalPrice = listing.pricePerUnit * quantityToBuy;
        require(msg.value >= totalPrice, "Insufficient payment");

        // Update listing
        listing.quantity -= quantityToBuy;
        if (listing.quantity == 0) {
            listing.isActive = false;
        }

        // Transfer tokens to buyer
        IERC1155(listing.tokenAddress).safeTransferFrom(
            address(this),
            msg.sender,
            listing.tokenId,
            quantityToBuy,
            ""
        );

        // Transfer funds to seller
        payable(listing.seller).transfer(totalPrice);

        // Refund excess payment
        if (msg.value > totalPrice) {
            payable(msg.sender).transfer(msg.value - totalPrice);
        }

        emit ListingSold(listingId, msg.sender, quantityToBuy, totalPrice);
    }

    function getListing(uint256 listingId) external view returns (Listing memory) {
        return listings[listingId];
    }
}
