import { PrismaClient } from "@prisma/client";

// Prevent multiple instances of Prisma Client in development
let prisma;

if (process.env.NODE_ENV === "production") {
  prisma = new PrismaClient();
} else {
  // In development, use a global variable so HMR doesn't create multiple instances
  if (!global.prisma) {
    global.prisma = new PrismaClient();
  }
  prisma = global.prisma;
}

export { prisma };
