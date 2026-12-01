import "dotenv/config";

const jwtSecret = process.env.JWT_SECRET;

// Sovellus ei saa käynnistyä puuttuvalla tai heikolla salaisuudella
if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error("JWT_SECRET puuttuu tai on alle 32 merkkiä");
}

export const config = {
  jwtSecret,
  accessTokenTtlSeconds: 15 * 60,
  refreshTokenTtlMs: 7 * 24 * 60 * 60 * 1000,
  isProduction: process.env.NODE_ENV === "production",
};
