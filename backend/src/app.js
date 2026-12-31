
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

// Import middlewares
import notFoundMiddleware from "./middleware/notFoundMiddleware.js";
import errorMiddleware from "./middleware/errorMiddleware.js";

// Database
import prisma from "./config/database.js";

// Import routes
import { createCustomerRouter } from "./routes/customerRoutes.js";
import { createPrescriptionRouter } from "./routes/prescriptionRoutes.js";
import { createSaleRouter } from "./routes/saleRoutes.js";
import { createSaleFulfillmentRouter } from "./routes/saleFulfillmentRoutes.js";
import medicineCategoryRoutes from "./routes/medicineCategoryRoutes.js";

import userRoutes from "./routes/userRoutes.js";
import authRoutes from "./routes/authRoutes.js";

const app = express();

// --------------------------------------------------
// Security Middleware
// --------------------------------------------------

app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// --------------------------------------------------
// Request Parsing Middleware
// --------------------------------------------------

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// --------------------------------------------------
// HTTP Request Logging
// --------------------------------------------------

if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// --------------------------------------------------
// Health Check
// --------------------------------------------------

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "MediPharm API is running",
    data: {
      status: "OK",
      environment: process.env.NODE_ENV || "development",
    },
  });
});

// Database connection test
app.get("/api/health/db", async (req, res, next) => {
  try {
    const result = await prisma.$queryRaw`SELECT 1 AS connected`;

    res.status(200).json({
      success: true,
      message: "Database query executed successfully",
      data: {
        connected: Number(result[0].connected),
      },
    });
  } catch (error) {
    next(error);
  }
});

// --------------------------------------------------
// API Routes
// --------------------------------------------------

app.use("/api/v1/auth", authRoutes);

app.use("/api/v1/users", userRoutes);

app.use("/api/v1/customers", createCustomerRouter(prisma));

app.use("/api/v1/prescriptions", createPrescriptionRouter(prisma));

app.use("/api/v1/sales", createSaleRouter(prisma));

app.use("/api/v1/sales", createSaleFulfillmentRouter(prisma));

app.use("/api/v1/medicine-categories", medicineCategoryRoutes);

// --------------------------------------------------
// Error Handling
// --------------------------------------------------

app.use(notFoundMiddleware);

// Global error handler (must be registered last)
app.use(errorMiddleware);

export default app;
