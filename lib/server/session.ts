import type { User } from "@/lib/types";
import { Problem } from "./http";

/** Who is signed in, or null. */
export const currentUser = async (_request: Request): Promise<User | null> => null;

/** The same, for a page the server is drawing. */
export const pageUser = async (): Promise<User | null> => null;

/** The same, for things that need an account. */
export async function requireUser(request: Request): Promise<User> {
  const user = await currentUser(request);
  if (!user) throw new Problem(401, "signed_out", "Sign in to do that.");
  return user;
}
