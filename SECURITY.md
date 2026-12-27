# Security Policy

## Supported Versions

Only the latest release on the `main` branch (and the live deployment of CyberPress) is actively maintained with security updates.

| Version | Supported |
| ------- | --------- |
| `4.x` (`main`) | Yes |
| `< 4.0` | No |

## Architecture & Scope

CyberPress runs **100% locally inside the user's browser** using pure Rust compiled to WebAssembly (`#![forbid(unsafe_code)]`) and static frontend assets:
- No backend database or user credentials are stored on a server.
- All simulated terminals, scanners, phishing emails, and OWASP labs are deterministic in-memory simulations.

In-scope security reports include:
- Cross-Site Scripting (XSS) or DOM injection flaws in `web/src/`.
- Malicious or vulnerable dependencies in `Cargo.toml` or `web/package.json`.
- Accidental secret exposure or unsafe CI workflow configurations.

## Reporting a Vulnerability

**Please do NOT report security vulnerabilities in public GitHub Issues.**

Instead, please report them privately using **GitHub Private Vulnerability Reporting / Security Advisories** under the **Security** tab of `wwerrss/cyberpress`.

Include:
1. A clear description of the vulnerability and its impact.
2. Steps to reproduce (or a minimal proof-of-concept).
3. Any suggested fix or mitigation if known.

We appreciate responsible disclosure and will acknowledge valid reports as quickly as possible.
