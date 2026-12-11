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
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
const CREDS_FILE = path.join(os.homedir(), ".pi", "agent", "piazza-auth.json");
const SERVER_NAME = "piazza";
const SERVER_DESCRIPTION = "Browse Piazza course forums (read-only)";
/**
 * Load credentials from the auth file
 */
function loadCredentials() {
    try {
        if (!fs.existsSync(CREDS_FILE)) {
            return null;
        }
        const content = fs.readFileSync(CREDS_FILE, "utf-8");
        return JSON.parse(content);
    }
    catch (error) {
        console.warn("[pi-piazza] Failed to load credentials:", error);
        return null;
    }
}
/**
 * Save credentials to the auth file with restricted permissions
 */
function saveCredentials(creds) {
    try {
        const dir = path.dirname(CREDS_FILE);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
        }
        fs.writeFileSync(CREDS_FILE, JSON.stringify(creds, null, 2), { mode: 0o600 });
    }
    catch (error) {
        throw new Error(`Failed to save credentials: ${error}`);
    }
}
/**
 * Delete the credentials file
 */
function deleteCredentials() {
    try {
        if (fs.existsSync(CREDS_FILE)) {
            fs.unlinkSync(CREDS_FILE);
        }
    }
    catch (error) {
        throw new Error(`Failed to delete credentials: ${error}`);
    }
}
/**
 * Register the Piazza MCP server with the stored credentials.
 *
 * Reads ~/.pi/agent/piazza-auth.json and registers a stdio MCP server that runs
 * `uvx piazza-mcp@latest` with PIAZZA_EMAIL / PIAZZA_PASSWORD in its environment.
 * Missing/invalid credentials or a registration error are logged as a warning and
 * never crash the session; Piazza simply stays unavailable until /piazza-login.
 *
 * Returns true when the server was registered, false otherwise.
 */
function registerPiazzaMcpServer(pi) {
    try {
        const creds = loadCredentials();
        if (!creds || !creds.email || !creds.password) {
            console.warn("[pi-piazza] No valid Piazza credentials found. Run /piazza-login to enable Piazza tools.");
            return false;
        }
        pi.registerMcpServer(SERVER_NAME, {
            command: "uvx",
            args: ["piazza-mcp@latest"],
            env: {
                PIAZZA_EMAIL: creds.email,
                PIAZZA_PASSWORD: creds.password,
            },
            exposure: "codemode",
            description: SERVER_DESCRIPTION,
        });
        return true;
    }
    catch (error) {
        console.warn(`[pi-piazza] Failed to register Piazza MCP server: ${error instanceof Error ? error.message : String(error)}`);
        return false;
    }
}
/**
 * Unregister the Piazza MCP server if it is registered. Never throws.
 */
function unregisterPiazzaMcpServer(pi) {
    try {
        pi.unregisterMcpServer(SERVER_NAME);
    }
    catch (error) {
        console.warn(`[pi-piazza] Failed to unregister Piazza MCP server: ${error instanceof Error ? error.message : String(error)}`);
    }
}
export default function piazzaExtension(pi) {
    // On session start, register the server if credentials exist. Servers
    // registered during load connect when the session starts.
    pi.on("session_start", async (_event, ctx) => {
        if (registerPiazzaMcpServer(pi)) {
            ctx.ui.notify("Piazza MCP server registered. Piazza tools are available.", "info");
        }
    });
    // Register /piazza-login command
    pi.registerCommand("piazza-login", {
        description: "Log in to Piazza with your credentials",
        handler: async (_args, ctx) => {
            try {
                // Prompt for email
                const email = await ctx.ui.input("Piazza email:", "");
                if (!email || !email.trim()) {
                    ctx.ui.notify("Login cancelled: no email provided", "warning");
                    return;
                }
                // Prompt for password
                // Note: Pi's ctx.ui.input does not support masked input
                const password = await ctx.ui.input("Piazza password (WARNING: will be visible during typing):", "");
                if (!password || !password.trim()) {
                    ctx.ui.notify("Login cancelled: no password provided", "warning");
                    return;
                }
                // Save credentials
                const creds = {
                    email: email.trim(),
                    password: password.trim(),
                };
                saveCredentials(creds);
                // Re-register so the new credentials apply immediately, without /reload.
                unregisterPiazzaMcpServer(pi);
                registerPiazzaMcpServer(pi);
                ctx.ui.notify("Piazza credentials saved. Piazza tools are available immediately.", "info");
            }
            catch (error) {
                ctx.ui.notify(`Login failed: ${error instanceof Error ? error.message : String(error)}`, "error");
            }
        },
    });
    // Register /piazza-logout command
    pi.registerCommand("piazza-logout", {
        description: "Log out of Piazza and remove stored credentials",
        handler: async (_args, ctx) => {
            try {
                // Unregister the server and delete credentials
                unregisterPiazzaMcpServer(pi);
                deleteCredentials();
                ctx.ui.notify("Piazza logged out. Credentials removed and MCP server unregistered.", "info");
            }
            catch (error) {
                ctx.ui.notify(`Logout failed: ${error instanceof Error ? error.message : String(error)}`, "error");
            }
        },
    });
}
