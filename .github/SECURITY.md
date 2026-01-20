# Security Policy

## Supported Versions
We actively support the following versions with security updates:
- **Main Branch (Latest):** Full support, including entropy-related patches
- **Release v1.x:** Security patches only; entropy equilibrium maintained
- **Older Versions:** No longer supported; upgrade to prevent entropy drift

## Reporting a Vulnerability
If you discover a security vulnerability in the Planetary Homeostasis DAO (PHD), please report it responsibly. We appreciate your help in keeping planetary entropy in check and preventing global disorder!

### How to Report
- **Email:** security@phd.org (preferred for sensitive issues involving entropy manipulation)
- **PGP Key:** Use our public key for encrypted communications:
  ```
  -----BEGIN PGP PUBLIC KEY BLOCK-----
  Version: GnuPG v1

  mQENBFYJL4oBCACrQ0JzQ8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8
  [Insert full PGP public key here - replace with actual key]
  -----END PGP PUBLIC KEY BLOCK-----
  ```
- **GitHub Issue:** For non-sensitive bugs, use the [Bug Report Template](.github/ISSUE_TEMPLATE/bug_report.md) and mark as security-related.
- **Response Time:** We aim to acknowledge reports within 24 hours for entropy-critical issues and 48 hours otherwise. Updates provided every 7 days.

### What to Include
- A clear description of the vulnerability and its entropy impact (e.g., "Allows manipulation of global entropy levels, causing potential planetary instability").
- Steps to reproduce, including any entropy calculations or DAO proposals involved.
- Potential impact on entropy homeostasis (e.g., "Could increase global entropy by 1000 ERU").
- Any proof-of-concept code (shared privately).
- Your contact information and preferred disclosure timeline.

## Scope
### In Scope
- Smart contracts (Solidity code, including ERU token and voting mechanisms)
- Backend APIs (Node.js, especially entropy logging and AI predictions)
- Frontend applications (React, focusing on proposal and assembly interfaces)
- AI models and training scripts (e.g., entropy prediction exploits)
- Sensor firmware and simulators (MQTT data integrity)
- Assembler control systems (blueprint execution and entropy costs)
- Blockchain integrations (e.g., reentrancy in entropy reduction transactions)
- Entropy calculations, DAO governance, and Web4 ledger interactions

### Out of Scope
- Third-party dependencies (report to upstream maintainers)
- User-generated content or custom blueprints
- Physical hardware beyond simulation (e.g., real assemblers)
- Non-security bugs (use standard issue templates)
- Social engineering, phishing, or off-chain attacks
- General AI hallucinations not related to entropy

## Our Response Process
1. **Triage (0-24 hours):** Initial assessment and confirmation of entropy impact.
2. **Investigation (1-7 days):** Deeper analysis, involving internal security team and external auditors if needed.
3. **Fix Development (1-14 days):** Develop, test, and validate patches with entropy simulations.
4. **Disclosure (Coordinated):** Public release after fix deployment, crediting reporter.
5. **Post-Mortem:** Publish detailed analysis, lessons learned, and entropy mitigation strategies.

## Security Best Practices
- **For Contributors:** Run `npm audit`, `slither`, and entropy impact assessments before PRs.
- **For Users:** Use hardware wallets for ERU transactions; verify contract addresses via Etherscan.
- **Entropy Security:** Vulnerabilities affecting global entropy (e.g., infinite minting of ERU) are treated as critical and prioritized.

## Bounty Program
We offer competitive bounties for valid vulnerabilities, paid in ERU tokens or stablecoins:
- **Critical:** $15,000+ (e.g., DAO governance takeover or entropy collapse)
- **High:** $7,500 (e.g., significant entropy manipulation or data breaches)
- **Medium:** $2,500 (e.g., unauthorized assembly requests)
- **Low:** $1,000 (e.g., minor information disclosures)

Bounties scale with entropy impact. Eligibility requires responsible disclosure and no public exploitation.

## Responsible Disclosure
- Do not publicly disclose vulnerabilities until patched and disclosed by us.
- Allow 90 days for fixes; we may extend for complex entropy-related issues.
- We credit reporters in our changelog and security advisories (unless anonymity requested).

## Contact
- **Security Team:** security@phd.org
- **PGP Fingerprint:** ABC123DEF456GHI789JKL012MNO345PQR678STU901VWX234YZ (example)
- **Slack:** #security in our [Discord community](https://discord.gg/phd)
- **Emergency (Entropy Critical):** Call +1-800-ENTROPY (for immediate threats to global equilibrium)

## Additional Resources
- [Whitepaper Security Section](./docs/whitepaper.md#5-risks-and-mitigations)
- [Audit Reports](./audits/) (links to Mythril, OpenZeppelin audits)
- [OWASP Blockchain Top 10](https://owasp.org/www-project-blockchain/)
- [Entropy Equilibrium Guidelines](./docs/entropy-guidelines.md) (internal security standards)

Thank you for helping secure the future of entropy equilibrium! 🔒🚀
