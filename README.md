# pi-piazza

Pi extension for browsing Piazza course forums with credential management and MCP integration.

## Overview

`pi-piazza` is a Pi coding agent extension that adds Piazza course forum browsing capabilities through the [piazza-mcp](https://github.com/smchase/piazza-mcp) MCP server. It provides secure credential management via `/piazza-login` and `/piazza-logout` commands, enabling runtime authentication without hard-coded credentials.

**Features:**
- `/piazza-login`: Securely store Piazza credentials
- `/piazza-logout`: Remove stored credentials and unregister the MCP server
- Automatic MCP server registration when credentials are present (no manual `mcp.json` editing)
- Read-only access to Piazza forums (list classes, search posts, get post details)
- Credentials stored with 600 permissions in `~/.pi/agent/piazza-auth.json`

## Installation

### From npm (once published)

```bash
pi install npm:pi-piazza
```

### From GitHub

```bash
pi install git:github.com/Fustigate8933/pi-piazza
```

### Local development

```bash
git clone https://github.com/Fustigate8933/pi-piazza.git
cd pi-piazza
npm install
npm run build
pi install ./
```

## Prerequisites

- Pi coding agent 1.9.1 or later (the extension relies on `pi.registerMcpServer()`)
- `uv` or `uvx` installed (for running the piazza-mcp Python server)
- Piazza account with forum access

The extension invokes `uvx piazza-mcp@latest`, which downloads and runs the Python MCP server on demand.

## Usage

### 1. Log in to Piazza

```
/piazza-login
```

You'll be prompted for:
- Your Piazza email
- Your Piazza password

**Note:** Pi's extension API does not support masked password input. The password will be visible during typing. It is stored in `~/.pi/agent/piazza-auth.json` with 600 permissions (readable only by you).

After logging in, the Piazza MCP server is registered automatically and the tools are available immediately — no manual file editing and no `/reload` required.

### 2. Use Piazza tools

Once logged in, the following MCP tools become available via codemode:

- `mcp__piazza__list_classes`: List your enrolled Piazza classes
- `mcp__piazza__set_class`: Set the active class context
- `mcp__piazza__search_posts`: Search posts in the active class
- `mcp__piazza__get_post`: Get detailed post content

Example in codemode:

```javascript
// List available classes
const classes = await tools.mcp__piazza__list_classes({});

// Set active class
await tools.mcp__piazza__set_class({ class_id: "abc123" });

// Search posts
const results = await tools.mcp__piazza__search_posts({ query: "homework" });
```

### 3. Log out

```
/piazza-logout
```

This unregisters the MCP server and removes the stored credentials. Piazza tools are no longer available.

## Security

- Credentials are stored in plaintext at `~/.pi/agent/piazza-auth.json` with 600 permissions (owner read/write only)
- This mirrors Pi's own credential storage model in `~/.pi/agent/models.json` and `~/.pi/agent/auth.json`
- The credentials file is excluded from git via `.gitignore`
- Passwords are never logged, printed to the terminal, or included in tool outputs
- The piazza-mcp server is read-only: no posting or modification of Piazza content

**Warning:** Masked password input is not currently supported by Pi's extension API. During `/piazza-login`, your password will be visible while typing. If this is a concern, wait for masked input support in future Pi versions.

## MCP Server Details

This extension registers the [piazza-mcp](https://github.com/smchase/piazza-mcp) Python package (v0.1.2+), which provides:

- **Command:** `uvx piazza-mcp@latest`
- **Environment variables:** `PIAZZA_EMAIL`, `PIAZZA_PASSWORD` (passed directly to the server process)
- **Tools:** list_classes, set_class, search_posts, get_post
- **Mode:** Read-only (no posting capabilities)

The server is registered with `exposure: "codemode"` so tools are available to codemode scripts but not directly in the system prompt.

**Automatic registration:** On Pi 1.9.1+, the extension uses `pi.registerMcpServer()` to register the server at session start and after `/piazza-login`. No manual `mcp.json` entry is required.

**Note on stale config:** If a server named `piazza` already exists in `~/.pi/agent/mcp.json` from an older setup, it takes precedence over the extension's auto-registration and can be removed.

## Development

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Watch mode
npm run watch

# Test locally
pi -e ./dist/index.js
```

## Troubleshooting

**Server won't connect:**
- Verify `uv` or `uvx` is installed: `which uvx`
- Check credentials are valid by logging into Piazza web interface
- Run `/mcp` in a Pi session to see server status
- Check `~/.pi/agent/mcp.log` for connection errors

**Credentials not persisting:**
- Ensure `~/.pi/agent` directory exists and is writable
- Check file permissions: `ls -la ~/.pi/agent/piazza-auth.json` should show `-rw-------`

**Tools not appearing:**
- Run `/piazza-login` (no `/reload` needed on Pi 1.9.1+)
- Verify server is registered: `/mcp` in a Pi session
- Check server state shows as "connected"
- Try `/piazza-logout` then `/piazza-login` again
- Remove any stale `piazza` entry from `~/.pi/agent/mcp.json` that would override auto-registration

## License

MIT

## Contributing

Contributions welcome! Please open an issue or PR on [GitHub](https://github.com/Fustigate8933/pi-piazza).

## Related Projects

- [piazza-mcp](https://github.com/smchase/piazza-mcp) - The underlying MCP server
- [Pi coding agent](https://pi.dev) - The host environment
