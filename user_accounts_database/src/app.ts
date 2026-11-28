import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import cookieParser from "cookie-parser";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Handling non-existent routes
app.use((_req: Request, res: Response, _next: NextFunction) => {
    res.status(404).send("Route not found")
});

// Initilise the server 
app.listen(3000, () => {
    console.log(`[server]: Server is running at http://localhost:3000/api`);

});
