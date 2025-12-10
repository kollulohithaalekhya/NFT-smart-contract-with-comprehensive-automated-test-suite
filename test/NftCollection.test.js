const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NftCollection", function () {
  let NftCollection, nft, owner, addr1, addr2, operator;
  const NAME = "CodeDelightNFT";
  const SYMBOL = "CDNFT";
  const BASE = "https://example.com/metadata/";
  const MAX_SUPPLY = 5;

  beforeEach(async function () {
    [owner, addr1, addr2, operator] = await ethers.getSigners();
    NftCollection = await ethers.getContractFactory("NftCollection");

    nft = await NftCollection.deploy(NAME, SYMBOL, BASE, MAX_SUPPLY);
    if (typeof nft.waitForDeployment === "function") {
      await nft.waitForDeployment();
    }
  });

  it("has correct initial config", async function () {
    expect(await nft.name()).to.equal(NAME);
    expect(await nft.symbol()).to.equal(SYMBOL);
    expect(await nft.maxSupply()).to.equal(MAX_SUPPLY);
    expect(await nft.baseURI()).to.equal(BASE);
    expect(await nft.totalSupply()).to.equal(0);
  });

  it("only owner can mint", async function () {
    await expect(nft.connect(addr1).safeMint(addr1.address))
      .to.be.revertedWith("Ownable: caller is not the owner");

    await expect(nft.safeMint(addr1.address))
      .to.emit(nft, "Transfer")
      .withArgs(ethers.ZeroAddress, addr1.address, 1);

    expect(await nft.totalSupply()).to.equal(1);
    expect(await nft.ownerOf(1)).to.equal(addr1.address);
  });

  it("minting cannot exceed max supply", async function () {
    for (let i = 0; i < MAX_SUPPLY; i++) {
      await nft.safeMint(owner.address);
    }
    expect(await nft.totalSupply()).to.equal(MAX_SUPPLY);
    await expect(nft.safeMint(owner.address)).to.be.revertedWith("max supply reached");
  });

  it("tokenURI returns base + tokenId", async function () {
    await nft.safeMint(addr1.address);
    expect(await nft.tokenURI(1)).to.equal(BASE + "1");
    await expect(nft.tokenURI(999)).to.be.revertedWith("tokenURI: non-existent token");
  });

  it("transfers update balances and ownership", async function () {
    await nft.safeMint(addr1.address);

    expect(await nft.ownerOf(1)).to.equal(addr1.address);

    await expect(
      nft.connect(addr1).transferFrom(addr1.address, addr2.address, 1)
    )
      .to.emit(nft, "Transfer")
      .withArgs(addr1.address, addr2.address, 1);

    expect(await nft.ownerOf(1)).to.equal(addr2.address);
  });

  it("approvals allow transfer by approved address", async function () {
    await nft.safeMint(addr1.address);

    await expect(nft.connect(addr1).approve(addr2.address, 1))
      .to.emit(nft, "Approval")
      .withArgs(addr1.address, addr2.address, 1);

    await expect(
      nft.connect(addr2).transferFrom(addr1.address, owner.address, 1)
    )
      .to.emit(nft, "Transfer")
      .withArgs(addr1.address, owner.address, 1);

    expect(await nft.ownerOf(1)).to.equal(owner.address);
  });

  it("operator approvals allow transfer of multiple tokens", async function () {
    await nft.safeMint(addr1.address);
    await nft.safeMint(addr1.address);

    await expect(nft.connect(addr1).setApprovalForAll(operator.address, true))
      .to.emit(nft, "ApprovalForAll")
      .withArgs(addr1.address, operator.address, true);

    await expect(
      nft.connect(operator).transferFrom(addr1.address, addr2.address, 1)
    )
      .to.emit(nft, "Transfer")
      .withArgs(addr1.address, addr2.address, 1);
  });

  it("pause / unpause blocks minting for non-owner", async function () {
    await nft.pause();

    await expect(nft.safeMint(addr1.address)).to.be.revertedWith("Pausable: paused");

    await nft.unpause();
    await nft.safeMint(addr1.address);

    expect(await nft.totalSupply()).to.equal(1);
  });

  it("burn updates totalSupply and ownership", async function () {
    await nft.safeMint(addr1.address);

    expect(await nft.totalSupply()).to.equal(1);

    await expect(nft.connect(addr1).burn(1))
      .to.emit(nft, "Transfer")
      .withArgs(addr1.address, ethers.ZeroAddress, 1);

    expect(await nft.totalSupply()).to.equal(0);
    await expect(nft.ownerOf(1)).to.be.revertedWith("ERC721: invalid token ID");
  });

  it("reverts on invalid operations", async function () {
    await expect(nft.transferFrom(addr1.address, addr2.address, 99)).to.be.reverted;
    await expect(nft.approve(addr2.address, 99)).to.be.reverted;
    await expect(nft.safeMint(ethers.ZeroAddress)).to.be.revertedWith("mint to zero address");
  });

  it("rough gas assertion: mint + transfer should stay reasonable", async function () {
    const txMint = await nft.safeMint(addr1.address);
    const receiptMint = await txMint.wait();

    const txTransfer = await nft
      .connect(addr1)
      .transferFrom(addr1.address, addr2.address, 1);
    const receiptTransfer = await txTransfer.wait();
    const gasUsed = receiptMint.gasUsed + receiptTransfer.gasUsed;

    const threshold = 600000n;

    expect(gasUsed < threshold).to.equal(true);
  });
});
