# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in FairMailer or any official FairMailer SDK, CLI, MCP server, or plugin, please report it privately to:

- **Email:** [contact@fairmailer.com](mailto:contact@fairmailer.com)
- **Security contact metadata:** https://fairmailer.com/.well-known/security.txt
- **Policies & sending rules:** https://fairmailer.com/policies

Please include a clear description of the issue, steps to reproduce, and any relevant proof-of-concept details. Do not open public GitHub issues for undisclosed security vulnerabilities.

## API Key Handling

- Never commit `ce_live_...` or `ce_test_...` API keys to source control.
- Read keys from environment variables (`FAIRMAILER_API_KEY`) or a secrets manager.
- Use `ce_test_...` keys during development and CI (simulated delivery only).

## Scope & Compliance

- **Strictly transactional email only:** FairMailer is built for application-triggered transactional messages (sign-in codes, receipts, password resets, account updates). Bulk marketing blasts and cold outreach are prohibited.
- **Compliance note:** FairMailer does **not** hold HIPAA BAA, PCI DSS, FINRA 4511 WORM, HECVAT, or SOC 2 Type II certifications today. Do not send regulated PHI or payment card data through FairMailer.
