/**
 * Pi Piazza Extension
 *
 * Adds Piazza course forum browsing to Pi sessions via the piazza-mcp server.
 * Provides /piazza-login and /piazza-logout commands for credential management.
 *
 * The piazza-mcp server (https://github.com/smchase/piazza-mcp) provides read-only
 * access to Piazza forums through MCP tools.
 *
 * Note: Due to version constraints, this extension manages credentials but requires
 * manual MCP server configuration. See README for setup instructions.
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
export default function piazzaExtension(pi: ExtensionAPI): void;
