import type { RequestHandler, Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { findUser, firstUser } from './queries/lookups';
import type { User } from './types';

// There is no authentication. The web app says who is "signed in" with the X-User-Id header;
// without a known user id the request counts as the first user.
export function currentUser(db: DatabaseSync): RequestHandler {
  return (req, res, next) => {
    const id = Number(req.get('X-User-Id'));
    res.locals.currentUser = (Number.isInteger(id) ? findUser(db, id) : undefined) ?? firstUser(db);
    next();
  };
}

export function getCurrentUser(res: Response): User {
  const user: User | undefined = res.locals.currentUser;
  if (!user) throw new Error('There are no users in the database');
  return user;
}
