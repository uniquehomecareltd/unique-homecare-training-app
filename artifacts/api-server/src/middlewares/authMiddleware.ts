import { type Request, type Response, type NextFunction } from "express";

export async function authMiddleware(
  _req: Request,
  _res: Response,
  next: NextFunction,
) {
  next();
}
