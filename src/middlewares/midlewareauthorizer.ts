
import type { Request, Response, NextFunction } from "express";

export function authorizeRole(role: "admin" | "user") {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.user;


    if (!user) {
      return res.status(401).json({
        message: "Silakan login terlebih dahulu",
      });
    }
    
    if (user.role !== role) {
      return res.status(403).json({
        message: "Kamu tidak punya akses",
      });
    }

    
    next();
  };
}
