import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { Role } from "../generated/prisma/client.js";

export interface AuthUser {
  id: number;
  role: Role;
}

export const signAccessToken = (user: AuthUser): string =>
  jwt.sign({ role: user.role }, config.jwtSecret, {
    algorithm: "HS256",
    subject: String(user.id),
    expiresIn: config.accessTokenTtlSeconds,
  });

// Heittää virheen, jos allekirjoitus on väärä tai token on vanhentunut
export const verifyAccessToken = (token: string): AuthUser => {
  const payload = jwt.verify(token, config.jwtSecret, {
    algorithms: ["HS256"],
  });
  if (typeof payload === "string" || !payload.sub) {
    throw new Error("Invalid token payload");
  }
  return { id: Number(payload.sub), role: payload.role as Role };
};

// Refresh token on satunnainen merkkijono, ei JWT
export const createRefreshToken = (): string =>
  randomBytes(32).toString("base64url");

// SHA-256 riittää, koska token on pitkä ja satunnainen (toisin kuin salasana)
export const hashRefreshToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");
