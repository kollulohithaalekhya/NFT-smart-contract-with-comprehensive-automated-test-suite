# NFT Collection (ERC-721) — Hardhat + JS tests + Docker

## Overview
This project implements a minimal ERC-721 NFT contract with:
- Admin-only minting (owner)
- `maxSupply` enforcement
- Base URI + `tokenId` metadata (`baseURI + tokenId`)
- Pause/unpause of minting
- Burn by owner/approved
- Automated test suite (Hardhat + Mocha/Chai)
- Dockerfile that builds and runs tests automatically

## Files
- `contracts/NftCollection.sol` — main ERC-721 contract
- `test/NftCollection.test.js` — comprehensive tests (happy + edge cases)
- `hardhat.config.js`, `package.json` — toolchain
- `Dockerfile` — builds environment and runs tests
- `.dockerignore` — improves Docker build speed

## Requirements
- Docker (for containerized build & test)
- Or node >= 18 + npm (if you want to run locally without Docker)

## Run with Docker (recommended)
Build the image:
```bash
docker build -t nft-contract .
