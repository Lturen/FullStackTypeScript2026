import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import {
  createPostSchema,
  parseBody,
  parseId,
  updatePostSchema,
} from "../lib/validation.js";
import {
  authenticate,
  isOwnerOrAdmin,
  optionalAuthenticate,
} from "../middleware/auth.js";

const router = Router();

// Julkisesti näytettävät kirjoittajan tiedot
const author = { select: { id: true, username: true } } as const;

// Hakee postauksen, jota käyttäjä saa muokata. Muuten lähettää virheen.
const findEditablePost = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const post = id ? await prisma.post.findUnique({ where: { id } }) : null;
  // Toisen käyttäjän luonnoksen olemassaoloa ei paljasteta
  if (!post || (!post.published && !isOwnerOrAdmin(req.user, post.authorId))) {
    res.status(404).json({ error: "Post not found" });
    return null;
  }
  if (!isOwnerOrAdmin(req.user, post.authorId)) {
    res.status(403).json({ error: "Forbidden" });
    return null;
  }
  return post;
};

// Julkinen lista: vain julkaistut
router.get("/", async (_req, res) => {
  const posts = await prisma.post.findMany({
    where: { published: true },
    include: { author },
    orderBy: { id: "asc" },
  });
  res.status(200).json(posts);
});

// Omat postaukset, myös luonnokset. Pitää olla ennen /:id-reittiä.
router.get("/mine", authenticate, async (req, res) => {
  const posts = await prisma.post.findMany({
    where: { authorId: req.user!.id },
    include: { author },
    orderBy: { id: "asc" },
  });
  res.status(200).json(posts);
});

// Luonnoksen näkee vain kirjoittaja tai ADMIN
router.get("/:id", optionalAuthenticate, async (req, res) => {
  const id = parseId(req.params.id);
  const post = id
    ? await prisma.post.findUnique({ where: { id }, include: { author } })
    : null;
  if (!post || (!post.published && !isOwnerOrAdmin(req.user, post.authorId))) {
    res.status(404).json({ error: "Post not found" });
    return;
  }
  res.status(200).json(post);
});

router.post("/", authenticate, async (req, res) => {
  const input = parseBody(createPostSchema, req.body, res);
  if (!input) return;
  const post = await prisma.post.create({
    // Kirjoittaja otetaan tokenista, ei pyynnön rungosta
    data: { ...input, authorId: req.user!.id },
  });
  res.status(201).json(post);
});

router.patch("/:id", authenticate, async (req, res) => {
  const post = await findEditablePost(req, res);
  if (!post) return;
  const input = parseBody(updatePostSchema, req.body, res);
  if (!input) return;
  const updated = await prisma.post.update({
    where: { id: post.id },
    data: input,
  });
  res.status(200).json(updated);
});

router.delete("/:id", authenticate, async (req, res) => {
  const post = await findEditablePost(req, res);
  if (!post) return;
  await prisma.post.delete({ where: { id: post.id } });
  res.status(204).end();
});

export default router;
