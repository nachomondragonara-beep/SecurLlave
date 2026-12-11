import type { Config, Context } from "@netlify/functions";
import { handleRequest } from "../../lib/whatsapp/handler.mjs";

export default async (req: Request, _context: Context) => {
  return handleRequest(req, {
    env: (name: string) => Netlify.env.get(name),
    origin: new URL(req.url).origin,
  });
};

export const config: Config = {
  path: "/api/whatsapp",
  method: ["GET", "POST"],
};
