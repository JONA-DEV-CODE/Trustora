# Trustora Code Snippet Library

This directory contains reusable code snippets for common development patterns across the Trustora ecosystem.

## Supported IDEs & Editors

- **Visual Studio Code / Cursor**: `.vscode/trustora.code-snippets` (loaded automatically in workspace) and [`vscode/trustora.code-snippets`](./vscode/trustora.code-snippets).
- **JetBrains IDEs (RustRover, CLion, WebStorm, IntelliJ)**: [`jetbrains/Trustora.xml`](./jetbrains/Trustora.xml) (Live Templates).
- **Vim / Neovim**: [`ultisnips/rust.snippets`](./ultisnips/rust.snippets) & [`ultisnips/typescript.snippets`](./ultisnips/typescript.snippets).

## Available Snippets

### Rust & Soroban Smart Contracts

| Prefix | Name | Description |
|---|---|---|
| `trustora-contract` | Soroban Contract Boilerplate | Scaffold contract struct, `initialize`, and `contractimpl` |
| `trustora-contract-test` | Contract Unit Test | Scaffold test module with mock environment and `mock_all_auths` |
| `trustora-error-enum` | Contract Error Enum | `#[contracterror]` enum with error codes |
| `trustora-storage-get` | Instance Storage Get | Read instance storage with safe error handling |
| `trustora-storage-set` | Persistent Storage Set | Write persistent storage and extend TTL |
| `trustora-require-auth` | Require Authentication | Caller authentication check |
| `trustora-event-publish` | Publish Event | Emit typed Soroban event with topics |
| `trustora-quorum-slice` | Quorum Slice Validation | Validate attestor weights against threshold |
| `trustora-zk-verify` | ZK Proof Verification | Invoke ZK verifier contract |

### TypeScript & Client SDK

| Prefix | Name | Description |
|---|---|---|
| `trustora-invoke-contract` | Contract Invocation | Build and submit Soroban contract call with Stellar SDK |
| `trustora-verify-credential` | Credential Verification | Check expiration, signature, and revocation |
| `trustora-ws-subscribe` | WebSocket Event Stream | Subscribe to live event stream with reconnection logic |

For complete documentation on installation, configuration, and workflows, see [`docs/code-snippets.md`](../docs/code-snippets.md).
