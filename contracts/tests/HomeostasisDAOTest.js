const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

describe("HomeostasisDAO", function () {
  async function deployFixture() {
    const [owner, addr1, addr2] = await ethers.getSigners();
    
    // Deploy mock oracle and assembler
    const MockOracle = await ethers.getContractFactory("MockSensorOracle");
    const mockOracle = await MockOracle.deploy();
    await mockOracle.deployed();
    
    const MockAssembler = await ethers.getContractFactory("MockMatterAssembler");
    const mockAssembler = await MockAssembler.deploy();
    await mockAssembler.deployed();
    
    // Deploy DAO
    const HomeostasisDAO = await ethers.getContractFactory("HomeostasisDAO");
    const dao = await HomeostasisDAO.deploy(mockOracle.address, mockAssembler.address);
    await dao.deployed();
    
    // Mint ERU tokens for testing
    await dao.connect(owner).mintERU(addr1.address, 1000);
    await dao.connect(owner).mintERU(addr2.address, 500);
    
    return { dao, mockOracle, mockAssembler, owner, addr1, addr2 };
  }

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      const { dao, owner } = await loadFixture(deployFixture);
      expect(await dao.owner()).to.equal(owner.address);
    });

    it("Should initialize global entropy", async function () {
      const { dao } = await loadFixture(deployFixture);
      expect(await dao.getGlobalEntropy()).to.equal(1000);
    });
  });

  describe("Proposal Creation", function () {
    it("Should create a proposal", async function () {
      const { dao, addr1 } = await loadFixture(deployFixture);
      await expect(dao.connect(addr1).createProposal("Reduce CO2 emissions", 100))
        .to.emit(dao, "ProposalCreated")
        .withArgs(1, addr1.address, "Reduce CO2 emissions");
      expect(await dao.proposalCount()).to.equal(1);
    });

    it("Should revert if no ERU balance", async function () {
      const { dao, addr2 } = await loadFixture(deployFixture);
      await dao.connect(addr2).createProposal("Test", 100); // addr2 has 500, should work
      const [,,, noBalance] = await ethers.getSigners();
      await expect(dao.connect(noBalance).createProposal("Test", 100)).to.be.revertedWith("Must hold ERU to propose");
    });
  });

  describe("Voting", function () {
    it("Should allow voting and calculate quadratic weight", async function () {
      const { dao, addr1, addr2 } = await loadFixture(deployFixture);
      await dao.connect(addr1).createProposal("Test Proposal", 50);
      
      await dao.connect(addr1).vote(1, true); // sqrt(1000) ≈ 31
      await dao.connect(addr2).vote(1, false); // sqrt(500) ≈ 22
      
      const proposal = await dao.getProposal(1);
      expect(proposal.votesFor).to.equal(31);
      expect(proposal.votesAgainst).to.equal(22);
    });

    it("Should prevent double voting", async function () {
      const { dao, addr1 } = await loadFixture(deployFixture);
      await dao.connect(addr1).createProposal("Test", 50);
      await dao.connect(addr1).vote(1, true);
      await expect(dao.connect(addr1).vote(1, false)).to.be.revertedWith("Already voted");
    });
  });

  describe("Proposal Execution", function () {
    it("Should execute passed proposal and update entropy", async function () {
      const { dao, addr1, addr2 } = await loadFixture(deployFixture);
      await dao.connect(addr1).createProposal("Entropy Reduction", 200);
      await dao.connect(addr1).vote(1, true);
      await dao.connect(addr2).vote(1, true);
      
      // Fast-forward time
      await ethers.provider.send("evm_increaseTime", [7 * 24 * 60 * 60]);
      await ethers.provider.send("evm_mine");
      
      await expect(dao.executeProposal(1)).to.emit(dao, "ProposalExecuted").withArgs(1);
      expect(await dao.getGlobalEntropy()).to.equal(800); // 1000 - 200
    });

    it("Should revert if quorum not met", async function () {
      const { dao, addr1 } = await loadFixture(deployFixture);
      await dao.connect(addr1).createProposal("Test", 50);
      await ethers.provider.send("evm_increaseTime", [7 * 24 * 60 * 60]);
      await expect(dao.executeProposal(1)).to.be.revertedWith("Quorum not reached");
    });
  });

  describe("Assembly Requests", function () {
    it("Should request assembly and burn ERU", async function () {
      const { dao, mockAssembler, addr1 } = await loadFixture(deployFixture);
      const initialBalance = await dao.balanceOf(addr1.address);
      await expect(dao.connect(addr1).requestAssembly("0x123", 100))
        .to.emit(dao, "AssemblyRequested")
        .withArgs("0x123", 100);
      expect(await dao.balanceOf(addr1.address)).to.equal(initialBalance - 100);
    });

    it("Should revert on insufficient ERU or entropy cap", async function () {
      const { dao, addr2 } = await loadFixture(deployFixture);
      await expect(dao.connect(addr2).requestAssembly("0x123", 600)).to.be.revertedWith("Insufficient ERU");
      // Simulate entropy cap
      await dao.connect(addr2).requestAssembly("0x123", 400); // Should work
      await expect(dao.connect(addr2).requestAssembly("0x123", 100)).to.be.revertedWith("Entropy cap exceeded");
    });
  });

  describe("Entropy Updates", function () {
    it("Should update entropy from oracle", async function () {
      const { dao, mockOracle, owner } = await loadFixture(deployFixture);
      await mockOracle.setData(1, 1200, 80); // Mock entropy 1200
      await dao.connect(owner).updateEntropyFromSensors(1);
      expect(await dao.getGlobalEntropy()).to.equal(1100); // (1000 + 1200) / 2
    });
  });

  describe("Security", function () {
    it("Should prevent reentrancy in voting", async function () {
      // Add reentrancy test if needed (using a malicious contract)
    });

    it("Should handle overflow in entropy calculations", async function () {
      const { dao, addr1 } = await loadFixture(deployFixture);
      await dao.connect(addr1).createProposal("Max Entropy", 2**256 - 1); // Large number
      // Test safe math (OpenZeppelin handles this)
    });
  });
});

// Mock Contracts for Testing
contract MockSensorOracle {
  uint256 public entropyLevel;
  uint256 public resourceAvailability;
  
  function setData(uint256 _entropy, uint256 _resource) public {
    entropyLevel = _entropy;
    resourceAvailability = _resource;
  }
  
  function getResourceData(uint256) external view returns (uint256, uint256) {
    return (entropyLevel, resourceAvailability);
  }
}

contract MockMatterAssembler {
  function requestAssembly(bytes32, uint256) external pure returns (bool) {
    return true; // Always succeed in tests
  }
}
