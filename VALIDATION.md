# Pi Piazza Extension - Validation Report

## Package Structure

```
pi-piazza/
├── package.json         # Pi extension package metadata
├── tsconfig.json        # TypeScript configuration
├── LICENSE              # MIT license
├── README.md            # Comprehensive documentation
├── .gitignore           # Excludes node_modules, logs, credentials
├── src/
│   └── index.ts         # Extension source code
└── dist/
    ├── index.js         # Compiled JavaScript
    └── index.d.ts       # TypeScript declarations
```

## Extension Metadata (package.json)

```json
{
  "name": "pi-piazza",
  "version": "0.1.0",
  "keywords": ["pi-package", "piazza", "mcp"],
  "pi": {
    "extensions": ["./dist/index.js"]
  },
  "peerDependencies": {
    "@earendil-works/pi-coding-agent": "*",
    "typebox": "*"
  }
}
```

**Key points:**
- Declares as Pi package with `pi-package` keyword
- Uses `peerDependencies` with `"*"` range for host-provided packages (avoids duplicate-module warning)
- Entry point in `pi.extensions` array
- `devDependencies` pins `@earendil-works/pi-coding-agent@^1.9.1` for the `pi.registerMcpServer()` / `pi.unregisterMcpServer()` types

## MCP Server Registration (Pi 1.9.1)

Pi 1.9.1 provides `pi.registerMcpServer(name, config)` / `pi.unregisterMcpServer(name)`, which removes the need for any manual `~/.pi/agent/mcp.json` entry or `~/.pi/agent/piazza-env.sh` bash wrapper.

The extension registers a stdio MCP server:

```json
{
  "command": "uvx",
  "args": ["piazza-mcp@latest"],
  "env": {
    "PIAZZA_EMAIL": "<email>",
    "PIAZZA_PASSWORD": "<password>"
  },
  "exposure": "codemode",
  "description": "Browse Piazza course forums (read-only)"
}
```

**How it works:**
1. Extension loads → `session_start` handler reads `~/.pi/agent/piazza-auth.json`
2. If credentials are present and non-empty, `pi.registerMcpServer("piazza", …)` registers the server; it connects at session start
3. `/piazza-login` saves credentials (0600), then unregisters + re-registers so new credentials apply immediately without `/reload`
4. `/piazza-logout` calls `pi.unregisterMcpServer("piazza")` and deletes the credentials file
5. Missing/invalid credentials or a registration error are logged as a warning and never crash the session

## Commands

### /piazza-login
- Prompts for email (plain text)
- Prompts for password (visible during typing - Pi API limitation)
- Saves to `~/.pi/agent/piazza-auth.json` (600 permissions)
- Re-registers the MCP server so tools are available immediately

### /piazza-logout
- Unregisters the MCP server (guarded, never throws)
- Deletes `~/.pi/agent/piazza-auth.json`
- Notifies the user

## Credential Storage

**File:** `~/.pi/agent/piazza-auth.json` - JSON credentials (600 permissions)

**Security:**
- Mirrors Pi's own storage pattern (`~/.pi/agent/models.json`, `auth.json`)
- 600 permissions (owner read/write only)
- Credentials file in `.gitignore`
- Never logged or echoed
- No secrets in repo

## Validation

### Build
```bash
$ npm run build
> pi-piazza@0.1.0 build
> tsc
```
✓ Compiled successfully (clean, no errors)

### Extension Logic (mock harness)

A Node harness loaded `dist/index.js` with a mocked `ExtensionAPI` and a controlled `$HOME` (no real credentials touched):

- ✓ Both commands register: `piazza-login`, `piazza-logout`
- ✓ No creds file → `registerMcpServer` NOT called; warning logged; no crash
- ✓ Dummy creds (`test@example.com` / `dummy`) → `registerMcpServer("piazza", …)` called exactly once with:
  - `command: "uvx"`, `args: ["piazza-mcp@latest"]`
  - `env: { PIAZZA_EMAIL: "test@example.com", PIAZZA_PASSWORD: "dummy" }`
  - `exposure: "codemode"`, `description: "Browse Piazza course forums (read-only)"`
- ✓ `/piazza-logout` → `unregisterMcpServer("piazza")` called once + creds file deleted, no error
- ✓ `/piazza-login` → creds saved with mode `0600`, then unregister + re-register (1 each)

### Real Pi 1.9.1 Load

```bash
$ pi --agent-dir <tmp> -e ./dist/index.js -p "test"
```
- With a dummy creds file in a controlled `$HOME`: extension loads, `registerMcpServer` is invoked, and the built-in MCP support accepts the registration (no extension error). The only downstream failure is the disposable model API key (401), which is unrelated to the extension.
- With `-ne` (which disables the built-in MCP connector), Pi reports "MCP server 'piazza' is registered, but no loaded extension connects MCP servers" — expected, since `-ne` removes the built-in MCP support.

### MCP Server Launch (env plumbing)

```bash
$ PIAZZA_EMAIL=test@example.com PIAZZA_PASSWORD=dummy uvx piazza-mcp@latest
piazza_api.exceptions.AuthenticationError: Could not authenticate.
```
✓ Server launches and receives env vars (auth fails with dummy creds - expected, proves env plumbing reaches it)

### Git Status
- ✓ No credential files in repo
- ✓ No secrets printed or committed
- ✓ peerDependencies remain `"*"` for host packages

## Masked Password Input

**Current Status:** Not supported by Pi's ExtensionAPI

The `ctx.ui.input()` method does not have a `masked` or `password` parameter. The brief requested investigation of this, with a safe fallback.

**Fallback Implemented:**
- Warning message shown during password prompt
- Password visible during typing
- Stored securely with 600 permissions after entry
- Never logged or printed to output
- README documents this limitation

## Available Tools

Once logged in, these MCP tools become available:

- `mcp__piazza__list_classes` - List enrolled Piazza classes
- `mcp__piazza__set_class` - Set active class context
- `mcp__piazza__search_posts` - Search posts in active class
- `mcp__piazza__get_post` - Get detailed post content

**Read-only:** No posting or modification capabilities (inherent to piazza-mcp server)

## Usage Example

```
> /piazza-login
Piazza email: student@university.edu
Piazza password (WARNING: will be visible during typing): ********
✓ Piazza credentials saved. Piazza tools are available immediately.

[In codemode script]
const classes = await tools.mcp__piazza__list_classes({});
await tools.mcp__piazza__set_class({ class_id: classes[0].id });
const posts = await tools.mcp__piazza__search_posts({ query: "homework 3" });
```

## Limitations

1. **Requires Pi 1.9.1+**
   - `pi.registerMcpServer()` / `pi.unregisterMcpServer()` only exist in Pi 1.9.1+

2. **No Masked Password Input**
   - Pi API limitation
   - Password visible during typing
   - Warning shown to user
   - Documented in README

3. **Read-Only Access**
   - Inherent to piazza-mcp server
   - Cannot post or modify content

## Security Summary

✓ Credentials stored with 600 permissions
✓ Credential files excluded from git
✓ No secrets in committed code
✓ No secrets logged or printed
✓ Mirrors Pi's own storage model
✓ peerDependencies prevent module duplication
✓ Credentials passed directly to the MCP server process env (no env script on disk)
✗ Password visible during entry (API limitation - documented)
