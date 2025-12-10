FROM node:20-bullseye

# Install build tools
RUN apt-get update && apt-get install -y \
    python3 make g++ git \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./

# Install dependencies
RUN npm install --legacy-peer-deps

# Copy rest of project
COPY . .

# Compile contracts
RUN npx hardhat compile

# Default command: run tests
CMD ["npx", "hardhat", "test", "--show-stack-traces"]
