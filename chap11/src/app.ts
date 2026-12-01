import express, { Request, Response, NextFunction } from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.js";
import userRouter from "./routes/users.js";
import postRouter from "./routes/posts.js";

const app = express();

app.use(helmet()); // turvaheaderit vastauksiin
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/posts", postRouter);

// Virheidenkäsittelymiddleware
app.use(
  (
    err: Error & { status?: number },
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    // Esim. virheellinen JSON (400) tai liian suuri pyyntö (413)
    if (err.status && err.status >= 400 && err.status < 500) {
      res.status(err.status).json({ error: "Invalid request" });
      return;
    }
    console.error(err.message);
    res.status(500).json({ error: "Internal server error" });
  },
);

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`Express server running on port ${PORT}`);
});

export default app;
