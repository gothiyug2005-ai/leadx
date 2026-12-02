"use server";

import { refresh } from "next/cache";

import { requireUser } from "@/lib/auth";
import { removeConnection } from "@/lib/gmail/connection";
import { revokeToken } from "@/lib/gmail/oauth";

import { failFrom, ok, type ActionResult } from "./result";

export async function disconnectGmail(): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const refreshToken = await removeConnection(user.id);
    if (refreshToken) await revokeToken(refreshToken);
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}
