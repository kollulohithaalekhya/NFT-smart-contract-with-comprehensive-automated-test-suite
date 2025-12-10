// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";
import "@openzeppelin/contracts/utils/Strings.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/// @title NftCollection - simple ERC-721 with maxSupply, baseURI, pausable minting, and admin-only mint
contract NftCollection is ERC721, Ownable, Pausable {
    using Counters for Counters.Counter;
    using Strings for uint256;

    Counters.Counter private _tokenIdTracker;
    uint256 public immutable maxSupply;
    string private _baseTokenURI;
    uint256 public totalSupply;

    event BaseURIChanged(string newBaseURI);

    constructor(
        string memory name_,
        string memory symbol_,
        string memory baseURI_,
        uint256 maxSupply_
    ) ERC721(name_, symbol_) {
        require(maxSupply_ > 0, "maxSupply must be > 0");
        _baseTokenURI = baseURI_;
        maxSupply = maxSupply_;
        totalSupply = 0;
    }

    /**
     * @dev Admin-only safe mint. Mints next sequential tokenId.
     */
    function safeMint(address to) external onlyOwner whenNotPaused {
        require(to != address(0), "mint to zero address");
        require(totalSupply + 1 <= maxSupply, "max supply reached");

        _tokenIdTracker.increment();
        uint256 newId = _tokenIdTracker.current();

        totalSupply += 1;
        _safeMint(to, newId);
        // Transfer event emitted by _safeMint
    }

    /**
     * @dev Burn token. Can be called by owner or approved operator.
     */
    function burn(uint256 tokenId) external {
        require(_exists(tokenId), "burn: non-existent token");
        require(_isApprovedOrOwner(_msgSender(), tokenId), "burn: not owner nor approved");
        _burn(tokenId);
        totalSupply -= 1;
    }

    /**
     * @dev Pause and unpause minting (and other pausable ops).
     */
    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @dev Admin can update base URI
     */
    function setBaseURI(string calldata newBaseURI) external onlyOwner {
        _baseTokenURI = newBaseURI;
        emit BaseURIChanged(newBaseURI);
    }

    /**
     * @dev Override tokenURI to use baseURI + tokenId
     */
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_exists(tokenId), "tokenURI: non-existent token");
        string memory base = _baseTokenURI;
        return bytes(base).length > 0 ? string(abi.encodePacked(base, tokenId.toString())) : "";
    }

    /**
     * @dev Expose base URI
     */
    function baseURI() external view returns (string memory) {
        return _baseTokenURI;
    }

    // The following functions are overrides required by Solidity.

    // Note: OpenZeppelin's ERC721 _beforeTokenTransfer now has 4 args:
    // _beforeTokenTransfer(address from, address to, uint256 firstTokenId, uint256 batchSize)
    // We implement the matching signature and forward the call to super.
    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 firstTokenId,
        uint256 batchSize
    ) internal override {
        super._beforeTokenTransfer(from, to, firstTokenId, batchSize);
        // No additional logic required here. We keep a plain hook in case you want to add logic later.
    }
}
