import { eq } from "drizzle-orm";
import { db } from "../src/lib/db";
import { users } from "../src/lib/db/schema";
import { newId } from "../src/lib/ids";
import { newOpdsToken } from "../src/lib/opds-token";

const email = "diego@kindleletter.local";
const [existing] = await db.select().from(users).where(eq(users.email, email));
if (!existing) {
  await db.insert(users).values({
    id: newId(),
    email,
    name: "Diego",
    locale: "pt-BR",
    timezone: "America/Bahia",
    topics: ["ai", "startups", "brazil"],
    language: "both",
    kindleEmail: "diego@kindle.com",
    onboardedAt: new Date(),
    onboardingStep: "done",
    opdsToken: newOpdsToken(),
  });
}
console.log("seeded demo user", email);
process.exit(0);
