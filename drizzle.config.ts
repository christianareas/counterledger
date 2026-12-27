// --------------------------------------------------------------------------------
// Dependencies.
// --------------------------------------------------------------------------------

import { existsSync } from "node:fs"
import { defineConfig } from "drizzle-kit"

// --------------------------------------------------------------------------------
// Environment variables.
// --------------------------------------------------------------------------------

const environmentFile = ".env.local"
if (existsSync(environmentFile)) {
	process.loadEnvFile(environmentFile)
}

// --------------------------------------------------------------------------------
// Database URL.
// --------------------------------------------------------------------------------

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
	throw new Error("There's no DATABASE_URL environment variable.")
}

// --------------------------------------------------------------------------------
// Configuration.
// --------------------------------------------------------------------------------

export default defineConfig({
	dialect: "postgresql",
	schema: "./src/lib/db/schema.ts",
	out: "./drizzle",
	dbCredentials: { url: databaseUrl },
})

// --------------------------------------------------------------------------------
