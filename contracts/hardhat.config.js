require("@nomiclabs/hardhat-waffle");
require("@nomiclabs/hardhat-ethers");
require("@nomiclabs/hardhat-etherscan");
require("hardhat-gas-reporter");
require("hardhat-contract-sizer");
require("solidity-coverage");
require("@openzeppelin/hardhat-upgrades");
require("dotenv").config();

// Import custom tasks if any
// require("./tasks/deploy");

// Environment variables
const INFURA_PROJECT_ID = process.env.INFURA_PROJECT_ID || "";
const PRIVATE_KEY = process.env.PRIVATE_KEY || "";
const ETHERSCAN_API_KEY = process.env.ETHERSCAN_API_KEY || "";
const COINMARKETCAP_API_KEY = process.env.COINMARKETCAP_API_KEY || "";

module.exports = {
  solidity: {
    version: "0.8.19",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,  // Optimize for frequent calls (e.g., voting)
        details: {
          yul: true,  // Enable Yul optimizer for advanced bytecode
        },
      },
      viaIR: true,  // Intermediate representation for better optimization
      evmVersion: "paris",  // Latest EVM for entropy-related ops
    },
  },
  networks: {
    hardhat: {
      chainId: 1337,
      forking: {
        url: `https://mainnet.infura.io/v3/${INFURA_PROJECT_ID}`,  // Fork mainnet for realistic testing
        blockNumber: 17000000,  // Recent block
      },
      accounts: {
        mnemonic: "test test test test test test test test test test test junk",  // Deterministic for reproducibility
      },
      gas: 8000000,
      gasPrice: 20000000000,  // 20 gwei
    },
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 1337,
    },
    sepolia: {
      url: `https://sepolia.infura.io/v3/${INFURA_PROJECT_ID}`,
      accounts: [PRIVATE_KEY],
      chainId: 11155111,
      gas: 5000000,
      gasPrice: 20000000000,
    },
    mainnet: {
      url: `https://mainnet.infura.io/v3/${INFURA_PROJECT_ID}`,
      accounts: [PRIVATE_KEY],
      chainId: 1,
      gas: 5000000,
      gasPrice: 20000000000,
    },
    // Add custom networks for planetary sensors (e.g., IoTeX for IoT)
    iotex: {
      url: "https://babel-api.mainnet.iotex.io",
      accounts: [PRIVATE_KEY],
      chainId: 4689,
    },
  },
  etherscan: {
    apiKey: ETHERSCAN_API_KEY,
  },
  gasReporter: {
    enabled: process.env.REPORT_GAS !== undefined,
    currency: "USD",
    coinmarketcap: COINMARKETCAP_API_KEY,
    gasPrice: 20,  // gwei
    showTimeSpent: true,
    outputFile: "gas-report.txt",
    noColors: true,
  },
  contractSizer: {
    alphaSort: true,
    disambiguatePaths: false,
    runOnCompile: true,
    strict: true,
  },
  mocha: {
    timeout: 60000,  // 60s for complex tests
    parallel: true,  // Run tests in parallel for speed
    jobs: 4,  // Number of parallel jobs
  },
  paths: {
    sources: "./contracts",
    tests: "./tests",
    cache: "./cache",
    artifacts: "./artifacts",
  },
  typechain: {
    outDir: "typechain",
    target: "ethers-v5",
  },
  // Custom tasks for advanced operations
  tasks: {
    "deploy-dao": {
      description: "Deploy HomeostasisDAO and related contracts",
      action: async (taskArgs, hre) => {
        const { ethers } = hre;
        const [deployer] = await ethers.getSigners();
        console.log("Deploying contracts with account:", deployer.address);

        // Deploy mock oracle
        const MockOracle = await ethers.getContractFactory("MockSensorOracle");
        const oracle = await MockOracle.deploy();
        await oracle.deployed();
        console.log("MockOracle deployed to:", oracle.address);

        // Deploy mock assembler
        const MockAssembler = await ethers.getContractFactory("MockMatterAssembler");
        const assembler = await MockAssembler.deploy();
        await assembler.deployed();
        console.log("MockAssembler deployed to:", assembler.address);

        // Deploy DAO
        const HomeostasisDAO = await ethers.getContractFactory("HomeostasisDAO");
        const dao = await HomeostasisDAO.deploy(oracle.address, assembler.address);
        await dao.deployed();
        console.log("HomeostasisDAO deployed to:", dao.address);

        // Verify on Etherscan if on mainnet/sepolia
        if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
          await hre.run("verify:verify", {
            address: dao.address,
            constructorArguments: [oracle.address, assembler.address],
          });
        }

        // Export addresses for frontend/backend
        const fs = require("fs");
        const addresses = {
          dao: dao.address,
          oracle: oracle.address,
          assembler: assembler.address,
        };
        fs.writeFileSync("deployed-addresses.json", JSON.stringify(addresses, null, 2));
      },
    },
  },
};
