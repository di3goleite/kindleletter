import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "../src/lib/db";
import { users } from "../src/lib/db/schema";
import { newId } from "../src/lib/ids";
import { newOpdsToken, tokensMatch } from "../src/lib/opds-token";
import { rotateOpdsToken } from "../src/lib/targets";

const email = `opds-test-${newId()}@kindleletter.local`;
const userId = newId();

describe("OPDS token persistence", () => {
  it("stores a token, validates it, and rejects the previous token after rotation", async () => {
    const first = newOpdsToken();
    await db.insert(users).values({
      id: userId,
      email,
      opdsToken: first,
    });
    const [stored] = await db.select().from(users).where(eq(users.opdsToken, first));
    expect(stored?.id).toBe(userId);
    expect(tokensMatch(stored?.opdsToken, first)).toBe(true);

    const second = await rotateOpdsToken(userId);
    expect(second).not.toBe(first);
    const [after] = await db.select().from(users).where(eq(users.id, userId));
    expect(tokensMatch(after?.opdsToken, first)).toBe(false);
    expect(tokensMatch(after?.opdsToken, second)).toBe(true);
    const [oldLookup] = await db.select().from(users).where(eq(users.opdsToken, first));
    expect(oldLookup).toBeUndefined();
  });
});

afterAll(async () => {
  await db.delete(users).where(eq(users.id, userId));
});
