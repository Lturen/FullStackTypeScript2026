import { Router, Request, Response } from "express";
import { prisma } from "./lib/prisma.js";
import { Prisma } from "./generated/prisma/client.js";

const router = Router();

// Palauttaa id:n vain, jos se on kelvollinen positiivinen kokonaisluku
const parseId = (value: unknown): number | null => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
};

// --- User routes ---
router.get("/api/v1/users", async (req: Request, res: Response) => {
  const users = await prisma.user.findMany({ orderBy: { id: "asc" } });
  res.status(200).json(users);
});

router.get("/api/v1/users/:id", async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const user = id ? await prisma.user.findUnique({ where: { id } }) : null;
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.status(200).json(user);
});

router.post("/api/v1/users", async (req: Request, res: Response) => {
  // Poimitaan vain sallitut kentät, ei koko req.bodya
  const { username, email } = req.body ?? {};
  if (typeof username !== "string" || typeof email !== "string") {
    res.status(400).json({ error: "username and email are required" });
    return;
  }
  try {
    const user = await prisma.user.create({ data: { username, email } });
    res.status(201).json(user);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      res.status(409).json({ error: "Email already in use" });
      return;
    }
    throw err;
  }
});

// --- Post routes ---
router.get("/api/v1/posts", async (req: Request, res: Response) => {
  const posts = await prisma.post.findMany({ orderBy: { id: "asc" } });
  res.status(200).json(posts);
});

router.get("/api/v1/posts/:id", async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const post = id
    ? await prisma.post.findUnique({
        where: { id },
        include: { author: true },
      })
    : null;
  if (!post) {
    res.status(404).json({ error: "Post not found" });
    return;
  }
  res.status(200).json(post);
});

export default router;
