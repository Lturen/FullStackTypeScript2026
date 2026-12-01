import { Request, Response, NextFunction } from "express";
import { AuthUser, verifyAccessToken } from "../lib/tokens.js";
import { Role } from "../generated/prisma/client.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const readUser = (req: Request): AuthUser | null => {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
  if (scheme !== "Bearer" || !token) return null;
  try {
    return verifyAccessToken(token);
  } catch {
    return null;
  }
};

// Vaatii kelvollisen access tokenin (muuten 401)
export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const user = readUser(req);
  if (!user) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  req.user = user;
  next();
};

// Julkisille reiteille: tunnistaa käyttäjän, jos token on mukana.
// Virheellinen tai vanhentunut token antaa 401, jotta frontend osaa uusia sen.
export const optionalAuthenticate = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.headers.authorization) {
    next();
    return;
  }
  authenticate(req, res, next);
};

// Rooliin perustuva valtuutus (403). Käytetään authenticaten jälkeen.
export const authorize =
  (...roles: Role[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };

// Omistajuustarkistus: oma resurssi tai ADMIN
export const isOwnerOrAdmin = (
  user: AuthUser | undefined,
  ownerId: number,
): boolean => !!user && (user.id === ownerId || user.role === "ADMIN");
