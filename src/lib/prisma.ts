import "server-only";

import { PrismaNeon } from "@prisma/adapter-neon";

import { PrismaClient } from "@/generated/prisma/client";

import { getServerEnv } from "./env";

const globalForPrisma = globalThis as unknown as {
  metricflowPrisma?: PrismaClient;
};

export function getPrisma(): PrismaClient {
  if (!globalForPrisma.metricflowPrisma) {
    const adapter = new PrismaNeon({
      connectionString: getServerEnv().DATABASE_URL,
    });

    globalForPrisma.metricflowPrisma = new PrismaClient({ adapter });
  }

  return globalForPrisma.metricflowPrisma;
}
