# Contributing to Planetary Homeostasis DAO

Welcome! We're excited to have you contribute to the future of planetary entropy equilibrium. This guide outlines how to get started, our development process, and best practices for maintaining isomorphic balance.

## Table of Contents
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Coding Standards](#coding-standards)
- [Workflow](#workflow)
- [Testing](#testing)
- [Security](#security)
- [Documentation](#documentation)
- [Community](#community)

## Getting Started
### Prerequisites
- Node.js 18+, Python 3.9+, Docker, Hardhat, Git
- Familiarity with blockchain, AI, and thermodynamics (entropy concepts)
- Join our [Discord](https://discord.gg/phd) for discussions

### First Steps
1. Fork the repo and clone: `git clone https://github.com/yourusername/planetary-homeostasis-dao.git`
2. Read the [README](./README.md) and [Whitepaper](./docs/whitepaper.md)
3. Pick an issue from [GitHub Issues](https://github.com/KOSASIH/planetary-homeostasis-dao/issues) labeled `good-first-issue`

## Development Setup
### Local Environment
```bash
# Install dependencies
npm install  # Root for shared tools
cd contracts && npm install
cd ../backend && npm install
cd ../frontend && npm install
cd ../ai-models && pip install -r requirements.txt

# Run full stack
docker-compose up --build
```

### IDE Recommendations
- VS Code with Solidity, Python, and React extensions
- Prettier for formatting, ESLint for linting

## Coding Standards
### General
- Follow [Conventional Commits](https://conventionalcommits.org/): `feat: add entropy prediction`
- Use TypeScript where possible for type safety
- Comments: Explain entropy logic (e.g., "Reduces global entropy by X ERU")

### Language-Specific
- **Solidity:** Use OpenZeppelin patterns; gas-optimize with `view` functions
- **JavaScript/Node:** Async/await, no callbacks; use Joi for validation
- **Python:** PEP 8; type hints for AI scripts
- **React:** Hooks over classes; accessibility with ARIA

### Entropy Principles
- Every change must assess entropy impact (see PR template)
- Prefer negentropy-increasing features (e.g., efficient assemblies)
- Avoid entropy spikes (e.g., no infinite loops in simulations)

## Workflow
### Branching
- `main`: Production-ready code
- `develop`: Integration branch
- Feature branches: `feature/entropy-prediction`
- Bug fixes: `fix/sensor-anomaly`

### Pull Requests
1. Create from your branch to `develop`
2. Use the [PR Template](./.github/PULL_REQUEST_TEMPLATE.md)
3. Ensure CI passes (tests, linting, security scans)
4. Request review from maintainers
5. Merge after approval

### Reviews
- At least 2 approvals required
- Focus on entropy homeostasis and security
- Use GitHub's review tools for suggestions

## Testing
### Types of Tests
- **Unit:** Individual functions (e.g., entropy calc)
- **Integration:** Component interactions (e.g., sensor to AI)
- **E2E:** Full user flows (e.g., proposal to assembly)
- **Entropy Simulation:** Test with high/low entropy scenarios

### Running Tests
```bash
# Contracts
cd contracts && npx hardhat test

# Backend
cd backend && npm test

# AI
cd ai-models && python -m pytest

# Full stack
docker-compose -f docker/docker-compose.test.yml up
```

### Coverage
Aim for 90%+ coverage; use tools like Istanbul and Coverage.py

## Security
- Follow the [Security Policy](./.github/SECURITY.md)
- Run `slither` on contracts before PRs
- No hardcoded secrets; use environment variables
- Report vulnerabilities privately

## Documentation
- Update docs for any API changes
- Use JSDoc for functions, Sphinx for Python
- Diagrams: Use Draw.io for architecture updates

## Community
### Code of Conduct
See [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md). Be respectful, inclusive, and focused on entropy balance.

### Recognition
- Contributors get ERU tokens and credit in releases
- Top contributors invited to governance votes
- Mentorship: Pair with experienced devs on complex features

### Communication
- Issues for bugs/features
- Discussions for ideas
- Discord for real-time chat

## Advanced Contributions
### AI Development
- Train models on diverse entropy data
- Validate with cross-entropy loss metrics
- Contribute blueprints for new assemblies

### Sensor/Assembler Work
- Test with real hardware (if available)
- Simulate planetary conditions (e.g., extreme temperatures)

### Blockchain Expertise
- Audit contracts for reentrancy
- Optimize gas for entropy transactions

## Questions?
- Check existing issues/docs first
- Ask in Discord or open a discussion

Thank you for contributing to a sustainable, entropy-minimized future! 🌍

