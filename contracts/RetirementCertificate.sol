// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title RetirementCertificate
 * @dev Soulbound NFT (non-transferable) representing proof of carbon credit retirement.
 */
contract RetirementCertificate is ERC721, ERC721URIStorage, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    uint256 private _tokenIdCounter;

    struct CertificateDetails {
        uint256 carbonCreditTokenId;
        uint256 amount;
        string reason;
        uint256 timestamp;
    }

    mapping(uint256 => CertificateDetails) public certificateDetails;

    event CertificateMinted(
        uint256 indexed certificateId,
        address indexed recipient,
        uint256 carbonCreditTokenId,
        uint256 amount,
        string reason
    );

    constructor() ERC721("Carbon Retirement Certificate", "CRC") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(MINTER_ROLE, msg.sender);
    }

    function mint(
        address to,
        uint256 carbonCreditTokenId,
        uint256 amount,
        string memory reason,
        string memory uri
    ) public onlyRole(MINTER_ROLE) returns (uint256) {
        uint256 tokenId = _tokenIdCounter;
        _tokenIdCounter++;

        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);

        certificateDetails[tokenId] = CertificateDetails({
            carbonCreditTokenId: carbonCreditTokenId,
            amount: amount,
            reason: reason,
            timestamp: block.timestamp
        });

        emit CertificateMinted(tokenId, to, carbonCreditTokenId, amount, reason);

        return tokenId;
    }

    function getCertificateDetails(uint256 tokenId) public view returns (CertificateDetails memory) {
        require(_ownerOf(tokenId) != address(0), "Certificate does not exist");
        return certificateDetails[tokenId];
    }

    // Soulbound: Prevent transfers
    function _update(address to, uint256 tokenId, address auth) internal override(ERC721) returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) {
            revert("Err: Token is Soulbound");
        }
        return super._update(to, tokenId, auth);
    }

    // The following functions are overrides required by Solidity.

    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721URIStorage, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
