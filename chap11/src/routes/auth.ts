import { Router, Request, Response, CookieOptions } from "express";
import { rateLimit } from "express-rate-limit";
import argon2 from "argon2";
import { config } from "../config.js";
import { prisma } from "../lib/prisma.js";
import {
  AuthUser,
  createRefreshToken,
  hashRefreshToken,
  signAccessToken,
} from "../lib/tokens.js";
import { loginSchema, parseBody, registerSchema } from "../lib/validation.js";
import { Prisma } from "../generated/prisma/client.js";

const router = Router();

const COOKIE_NAME = "refreshToken";

const cookieOptions: CookieOptions = {
  httpOnly: true, // JavaScript ei voi lukea
  secure: config.isProduction, // tuotannossa vain HTTPS
  sameSite: "strict", // rajoittaa CSRF-riskiä
  path: "/api/v1/auth", // lähetetään vain auth-reiteille
};

// Viisi epäonnistunutta kirjautumista 15 minuutissa per IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many login attempts, try again later" },
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests, try again later" },
});

// Käytetään, kun käyttäjää ei löydy, jotta vastausaika ei paljasta sitä
const dummyHash = await argon2.hash("dummy-password");

const newRefreshTokenData = (userId: number) => {
  const token = createRefreshToken();
  return {
    token,
    data: {
      userId,
      tokenHash: hashRefreshToken(token),
      expiresAt: new Date(Date.now() + config.refreshTokenTtlMs),
    },
  };
};

const sendTokens = (res: Response, user: AuthUser, refreshToken: string) => {
  res.cookie(COOKIE_NAME, refreshToken, {
    ...cookieOptions,
    maxAge: config.refreshTokenTtlMs,
  });
  res.set("Cache-Control", "no-store");
  res.status(200).json({ accessToken: signAccessToken(user) });
};

router.post("/register", registerLimiter, async (req, res) => {
  const input = parseBody(registerSchema, req.body, res);
  if (!input) return;

  // argon2.hash käyttää oletuksena argon2id:tä
  const passwordHash = await argon2.hash(input.password);

  try {
    const user = await prisma.user.create({
      // Roolia ei koskaan oteta pyynnöstä, vaan käytetään oletusta USER
      data: { username: input.username, email: input.email, passwordHash },
      select: { id: true, username: true, email: true, role: true },
    });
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

router.post("/login", loginLimiter, async (req, res) => {
  const input = parseBody(loginSchema, req.body, res);
  if (!input) return;

  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });
  const passwordOk = await argon2.verify(
    user?.passwordHash ?? dummyHash,
    input.password,
  );

  if (!user || !passwordOk) {
    // Sama viesti molemmissa tapauksissa
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const refresh = newRefreshTokenData(user.id);
  await prisma.refreshToken.create({ data: refresh.data });
  sendTokens(res, user, refresh.token);
});

router.post("/refresh", async (req: Request, res: Response) => {
  const reject = () => {
    res.clearCookie(COOKIE_NAME, cookieOptions);
    res.status(401).json({ error: "Invalid refresh token" });
  };

  const token: unknown = req.cookies?.[COOKIE_NAME];
  if (typeof token !== "string") {
    reject();
    return;
  }

  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashRefreshToken(token) },
    include: { user: true },
  });
  if (!stored || stored.expiresAt < new Date()) {
    reject();
    return;
  }

  const refresh = newRefreshTokenData(stored.userId);

  // Rotaatio: vanhan mitätöinti ja uuden luonti samassa transaktiossa.
  // updateMany onnistuu vain kerran, myös yhtäaikaisissa pyynnöissä.
  const rotated = await prisma.$transaction(async (tx) => {
    const claimed = await tx.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (claimed.count === 0) return false;
    await tx.refreshToken.create({ data: refresh.data });
    return true;
  });

  if (!rotated) {
    // Jo käytetty token esitettiin uudelleen: se on voinut vuotaa
    await prisma.refreshToken.updateMany({
      where: { userId: stored.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    reject();
    return;
  }

  sendTokens(res, stored.user, refresh.token);
});

router.post("/logout", async (req: Request, res: Response) => {
  const token: unknown = req.cookies?.[COOKIE_NAME];
  if (typeof token === "string") {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashRefreshToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  res.clearCookie(COOKIE_NAME, cookieOptions);
  res.status(204).end();
});

export default router;
