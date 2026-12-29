import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

// Import middlewares
import notFoundMiddleware from "./middleware/notFoundMiddleware.js";
import errorMiddleware from "./middleware/errorMiddleware.js";
import batchRoutes from "./routes/batchRoutes.js";
import expiryRoutes from "./routes/expiryRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js";
import stockRoutes from "./routes/stockRoutes.js";
import supplierRoutes from "./routes/supplierRoutes.js";
import purchaseOrderRoutes from "./routes/purchaseOrderRoutes.js";
import goodsReceiptRoutes from "./routes/goodsReceiptRoutes.js";
import inventoryAlertRoutes from "./routes/inventoryAlertRoutes.js";
import authRoutes from "./routes/authRoutes.js";

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Request parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cookie parsing middleware
app.use(cookieParser());

// HTTP request logging
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Health check endpoint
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

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/batches", batchRoutes);
app.use("/api/v1/expiry", expiryRoutes);
app.use("/api/v1/inventory", inventoryRoutes);
app.use("/api/v1/stock", stockRoutes);
app.use("/api/v1/suppliers", supplierRoutes);
app.use("/api/v1/purchase-orders", purchaseOrderRoutes);
app.use("/api/v1/goods-receipts", goodsReceiptRoutes);
app.use("/api/v1/alerts", inventoryAlertRoutes);
import prisma from "./config/database.js";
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

// API routes will be registered here.
// Example:
// app.use("/api/v1/auth", authRoutes);
// app.use("/api/v1/medicines", medicineRoutes);

// Handle undefined routes
app.use(notFoundMiddleware);

// Global error handler (must be registered last)
app.use(errorMiddleware);

export default app;