import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { parseId } from "../lib/validation.js";
import {
  authenticate,
  authorize,
  isOwnerOrAdmin,
} from "../middleware/auth.js";

const router = Router();

// passwordHash ei kuulu koskaan vastaukseen
const userFields = {
  id: true,
  username: true,
  email: true,
  role: true,
  createdAt: true,
} as const;

// Vain ADMIN näkee kaikki käyttäjät
router.get("/", authenticate, authorize("ADMIN"), async (_req, res) => {
  const users = await prisma.user.findMany({
    select: userFields,
    orderBy: { id: "asc" },
  });
  res.status(200).json(users);
});

// Omat tiedot tai ADMIN
router.get("/:id", authenticate, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  if (!isOwnerOrAdmin(req.user, id)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id },
    select: userFields,
  });
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.status(200).json(user);
});

export default router;
