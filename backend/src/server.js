import "dotenv/config";

import app from "./app.js";
import prisma from "./config/database.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect to MySQL
    await prisma.$connect();

    console.log("MySQL database connected successfully!");

    // Start Express server
    const server = app.listen(PORT, () => {
      console.log(`
       MediPharm Backend Server
  Environment : ${process.env.NODE_ENV || "development"}
  Port        : ${PORT}
  URL         : http://localhost:${PORT}
  Health      : http://localhost:${PORT}/api/health
      `);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      console.log(`${signal} received. Shutting down...`);

      server.close(async () => {
        await prisma.$disconnect();
        console.log("Database disconnected.");
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

  } catch (error) {
    console.error("Failed to start server:", error);

    await prisma.$disconnect();
    process.exit(1);
  }
};

startServer();