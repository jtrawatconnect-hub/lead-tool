# Security Rules

1. Never commit API keys, passwords, access tokens, private keys, cookies, or `.env` files.
2. Use GitHub Actions Secrets or the hosting provider's secret manager for credentials.
3. Grant the minimum repository permissions required.
4. Do not paste secrets into AI chats, issues, logs, screenshots, or documentation.
5. Review AI-generated diffs before merging.
6. Require explicit owner approval before production deployment, deleting data, changing billing, or modifying access permissions.
7. Do not expose customer or personal data in project notes.
8. If a secret is accidentally committed, revoke/rotate it immediately; deleting the visible file alone is not enough.
