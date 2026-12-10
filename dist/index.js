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
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
const CREDS_FILE = path.join(os.homedir(), ".pi", "agent", "piazza-auth.json");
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
        console.error("[pi-piazza] Failed to load credentials:", error);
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
 * Write environment variables to a shell script that can be sourced
 */
function writeEnvScript(creds) {
    const envScript = path.join(os.homedir(), ".pi", "agent", "piazza-env.sh");
    try {
        const content = `#!/bin/bash\nexport PIAZZA_EMAIL="${creds.email.replace(/"/g, '\\"')}"\nexport PIAZZA_PASSWORD="${creds.password.replace(/"/g, '\\"')}"\n`;
        fs.writeFileSync(envScript, content, { mode: 0o600 });
    }
    catch (error) {
        throw new Error(`Failed to write env script: ${error}`);
    }
}
/**
 * Delete the environment script
 */
function deleteEnvScript() {
    const envScript = path.join(os.homedir(), ".pi", "agent", "piazza-env.sh");
    try {
        if (fs.existsSync(envScript)) {
            fs.unlinkSync(envScript);
        }
    }
    catch (error) {
        // Best effort
        console.error("[pi-piazza] Failed to delete env script:", error);
    }
}
export default function piazzaExtension(pi) {
    // On session start, check for existing credentials
    pi.on("session_start", async (_event, ctx) => {
        const creds = loadCredentials();
        if (creds) {
            ctx.ui.notify("Piazza credentials loaded. Ensure MCP server is configured (see README)", "info");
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
                writeEnvScript(creds);
                ctx.ui.notify("Piazza credentials saved. Configure the MCP server in ~/.pi/agent/mcp.json (see README). Then run /reload.", "info");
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
                // Delete credentials and env script
                deleteCredentials();
                deleteEnvScript();
                ctx.ui.notify("Piazza credentials removed. Remove or disable the MCP server in ~/.pi/agent/mcp.json if no longer needed.", "info");
            }
            catch (error) {
                ctx.ui.notify(`Logout failed: ${error instanceof Error ? error.message : String(error)}`, "error");
            }
        },
    });
}
