import "dotenv/config";
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import cookieParser from "cookie-parser";
import { connectToDB } from './config/db';

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Handling non-existent routes
app.use((_req: Request, res: Response, _next: NextFunction) => {
    res.status(404).send("Route not found");
});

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
