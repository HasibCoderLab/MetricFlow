import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Use a direct Neon URL for CLI migrations when DIRECT_URL is set.
    // The app runtime always uses DATABASE_URL through the Neon adapter.
    url: process.env["DIRECT_URL"] || process.env["DATABASE_URL"],
  },
});
