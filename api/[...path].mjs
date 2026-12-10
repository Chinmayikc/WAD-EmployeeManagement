import { route } from "../server/index.mjs";

// Vercel's catch-all function forwards every /api/* request to the shared
// Node handler. Without this file, only /api itself is mapped to api/index.mjs
// and nested routes such as /api/auth/login fall through to the SPA rewrite.
export default route;
