import { PrismaClient } from '@prisma/client';

let prismaInstance: PrismaClient | null = null;
let dbAvailable = true;

export function getPrisma(): PrismaClient | null {
  if (!dbAvailable || !process.env.DATABASE_URL) {
    return null;
  }
  if (!prismaInstance) {
    prismaInstance = new PrismaClient();
  }
  return prismaInstance;
}

export function markDbUnavailable(err: unknown): void {
  if (dbAvailable) {
    console.warn(
      '[persistence] Postgres unavailable, falling back to in-memory rooms:',
      err instanceof Error ? err.message : String(err),
    );
    dbAvailable = false;
  }
}

export async function disconnectPrisma(): Promise<void> {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
  }
}
