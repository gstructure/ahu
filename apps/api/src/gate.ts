import { desc, eq } from "drizzle-orm";
import { schema, type Db } from "./db.ts";
import { getProtection } from "./protection.ts";
import { getNumbersVisible } from "./nutrition.ts";

const { assessments } = schema;

/** Las medidas y su comparación solo existen en modo estándar y sin embarazo/posparto (o sin responder). Bajo D10 no hay rastro. */
export async function bodyGate(db: Db, uid: string): Promise<{ allowed: boolean; numbersVisible: boolean; pregnancyOk: boolean }> {
  const [prot, numbersVisible] = [await getProtection(db, uid), await getNumbersVisible(db, uid)];
  const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  const pregnancyOk = (a?.data as { pregnancyOrPostpartum?: string } | undefined)?.pregnancyOrPostpartum === "no";
  return { allowed: prot.mode === "standard" && pregnancyOk, numbersVisible, pregnancyOk };
}
