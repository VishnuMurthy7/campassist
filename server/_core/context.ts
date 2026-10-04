import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { getAdminFromRequest, type AdminIdentity } from "../adminAuth";
import { getStudentFromRequest, type StudentIdentity } from "../studentAuth";
import { sdk } from "./sdk";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  admin: AdminIdentity | null;
  student: StudentIdentity | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;
  let admin: AdminIdentity | null = null;
  let student: StudentIdentity | null = null;

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  try {
    admin = await getAdminFromRequest(opts.req);
  } catch (error) {
    admin = null;
  }

  try {
    student = await getStudentFromRequest(opts.req);
  } catch (error) {
    student = null;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
    admin,
    student,
  };
}
