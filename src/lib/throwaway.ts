import { z } from "zod"
import { randomUUID } from "node:crypto"

export const throwaway = z.string().parse(randomUUID())

export function isPending(status: string) {
	return status === "pending"
}

export function isPosted(status: string) {
  return status === "posted";
}
