import type { AccountStatus } from "@prisma/client";

declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      status: AccountStatus;
    }

    interface Request {
      user?: User;
    }
  }
}

export {};
