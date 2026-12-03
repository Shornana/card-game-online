import "dotenv/config";
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import cookieParser from "cookie-parser";
import { connectToDB } from './config/db';
import ErrorHandler from './middlewares/ErrorHandler';
import { HttpException } from './utils/HttpExceptions';
import { AppRoutes } from './routes/AppRoutes';

const app = express();
const cors = require("cors");

app.use(cors({
  origin: "http://localhost:8080", 
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/api", AppRoutes);

// Handling non-existent routes
app.use((_req: Request, _res: Response, next: NextFunction) => {
    next(new HttpException(404, "Route not found"));
});

// Error handling (must stay last)
app.use(ErrorHandler);

// Initialise the server
const initialiseApp = async () => {
    try {
        app.listen(3000, () => {
            console.log(`[server]: Server is running at http://localhost:3000/api`);
        });
        await connectToDB();
    } catch (err) {
        console.error("[server]: Error starting the server: ", err);
        process.exit(1);
    }
};

initialiseApp();
