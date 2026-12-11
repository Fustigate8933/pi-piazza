/**
 * Pi Piazza Extension
 *
 * Adds Piazza course forum browsing to Pi sessions via the piazza-mcp server.
 * Provides /piazza-login and /piazza-logout commands for credential management.
 *
 * The piazza-mcp server (https://github.com/smchase/piazza-mcp) provides read-only
 * access to Piazza forums through MCP tools.
 *
 * The extension registers the MCP server at runtime with
 * `pi.registerMcpServer()` (Pi 1.9.1+), so users never edit mcp.json manually.
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
export default function piazzaExtension(pi: ExtensionAPI): void;
