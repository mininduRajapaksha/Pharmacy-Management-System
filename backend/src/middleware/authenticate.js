import { verifyAccessToken } from "../utils/jwt.js";

// Reads "Authorization: Bearer <token>" and sets req.user when the token is valid.
// Routes still enforce authentication themselves (e.g. requireActor), so a missing
// or invalid token simply leaves req.user unset.
export default function authenticate(req, res, next) {
  const header = req.headers.authorization;

  if (typeof header === "string") {
    const [scheme, token] = header.split(" ");

    if (scheme?.toLowerCase() === "bearer" && token) {
      try {
        const decoded = verifyAccessToken(token);
        req.user = { id: decoded.sub };
      } catch {
        // Invalid or expired token: leave req.user unset.
      }
    }
  }

  return next();
}
