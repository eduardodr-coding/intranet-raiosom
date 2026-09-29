import type { RequestUser } from '../common/auth/request-user.js';

declare global {
  namespace Express {
    interface Request {
      user?: RequestUser;
    }
  }
}

export {};
