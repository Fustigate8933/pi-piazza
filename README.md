# pi-piazza

Pi extension for browsing Piazza course forums with credential management and MCP integration.

## Overview

`pi-piazza` is a Pi coding agent extension that adds Piazza course forum browsing capabilities through the [piazza-mcp](https://github.com/smchase/piazza-mcp) MCP server. It provides secure credential management via `/piazza-login` and `/piazza-logout` commands, enabling runtime authentication without hard-coded credentials.

**Features:**
- `/piazza-login`: Securely store Piazza credentials
- `/piazza-logout`: Remove stored credentials and disable the MCP server
- Automatic MCP server registration when credentials are present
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

- Pi coding agent installed
- `uv` or `uvx` installed (for running the piazza-mcp Python server)
- Piazza account with forum access

The extension will automatically invoke `uvx piazza-mcp@latest`, which downloads and runs the Python MCP server on demand.

## Usage

### 1. Configure the MCP server

After installing the extension, add the Piazza MCP server to `~/.pi/agent/mcp.json`:

```json
{
  "mcpServers": {
    "piazza": {
      "command": "bash",
      "args": ["-c", "source ~/.pi/agent/piazza-env.sh 2>/dev/null && uvx piazza-mcp@latest"],
      "description": "Browse Piazza course forums (read-only)",
      "exposure": "codemode",
      "enabled": false
    }
  }
}
```

The extension will create `~/.pi/agent/piazza-env.sh` when you log in, which contains your credentials as environment variables.

**Important:** Set `"enabled": false` initially. Enable it after logging in by changing it to `true` and running `/reload`.

### 2. Log in to Piazza

```
/piazza-login
```

You'll be prompted for:
- Your Piazza email
- Your Piazza password

**Note:** Pi's current extension API does not support masked password input. The password will be visible during typing. It is stored securely in `~/.pi/agent/piazza-auth.json` with 600 permissions (readable only by you) and also written to `~/.pi/agent/piazza-env.sh` for the MCP server to source.

After logging in, enable the MCP server in `~/.pi/agent/mcp.json` by setting `"enabled": true`, then run `/reload`.

### 3. Use Piazza tools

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

### 4. Log out

```
/piazza-logout
```

This removes stored credentials and the env script. Disable the MCP server in `~/.pi/agent/mcp.json` by setting `"enabled": false` or removing the entry, then run `/reload`.

## Security

- Credentials are stored in plaintext at `~/.pi/agent/piazza-auth.json` with 600 permissions (owner read/write only)
- Credentials are also written to `~/.pi/agent/piazza-env.sh` (600 permissions) which the MCP server sources
- This mirrors Pi's own credential storage model in `~/.pi/agent/models.json` and `~/.pi/agent/auth.json`
- Both credential files are excluded from git via `.gitignore`
- Passwords are never logged, printed to the terminal, or included in tool outputs
- The piazza-mcp server is read-only: no posting or modification of Piazza content

**Warning:** Masked password input is not currently supported by Pi's extension API. During `/piazza-login`, your password will be visible while typing. If this is a concern, manually edit `~/.pi/agent/piazza-env.sh` after installation or wait for masked input support in future Pi versions.

## MCP Server Details

This extension manages credentials for the [piazza-mcp](https://github.com/smchase/piazza-mcp) Python package (v0.1.2+), which provides:

- **Command:** `uvx piazza-mcp@latest` (via bash wrapper to source credentials)
- **Environment variables:** `PIAZZA_EMAIL`, `PIAZZA_PASSWORD` (sourced from `~/.pi/agent/piazza-env.sh`)
- **Tools:** list_classes, set_class, search_posts, get_post
- **Mode:** Read-only (no posting capabilities)

The server is configured with `exposure: "codemode"` so tools are available to codemode scripts but not directly in the system prompt.

**Manual setup required:** Due to Pi version constraints (this extension targets Pi 0.79.x), automatic MCP server registration is not available. You must manually add the server configuration to `~/.pi/agent/mcp.json` as shown in the Usage section.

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
- Run `pi mcp list` to see server status
- Check `~/.pi/agent/mcp.log` for connection errors

**Credentials not persisting:**
- Ensure `~/.pi/agent` directory exists and is writable
- Check file permissions: `ls -la ~/.pi/agent/piazza-auth.json` should show `-rw-------`
- Check env script: `ls -la ~/.pi/agent/piazza-env.sh` should also show `-rw-------`

**Tools not appearing:**
- Verify server is registered: `/mcp` in Pi session
- Check server state shows as "connected"
- Try `/piazza-logout` then `/piazza-login` again

## License

MIT

## Contributing

Contributions welcome! Please open an issue or PR on [GitHub](https://github.com/Fustigate8933/pi-piazza).

## Related Projects

- [piazza-mcp](https://github.com/smchase/piazza-mcp) - The underlying MCP server
- [Pi coding agent](https://pi.dev) - The host environment
