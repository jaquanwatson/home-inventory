import { z } from "zod";
import { CONDITIONS } from "@/lib/items";
import { parseMoneyToCents } from "@/lib/money";

// FormData values arrive as string | File | null. Normalise to a trimmed string first.
const asString = (v: unknown) => (typeof v === "string" ? v.trim() : "");

const optionalText = (max: number) =>
  z.preprocess(asString, z.string().max(max, `Must be ${max} characters or fewer`)).transform((v) => v || null);

const optionalId = z
  .preprocess(asString, z.string().regex(/^\d*$/, "Invalid selection"))
  .transform((v) => (v ? Number(v) : null));

const optionalMoney = z
  .preprocess(asString, z.string())
  .refine((v) => v === "" || parseMoneyToCents(v) !== null, "Enter an amount like 49.99")
  .transform((v) => (v ? parseMoneyToCents(v) : null));

const isRealDate = (v: string) => {
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
};

export const itemInputSchema = z.object({
  name: z.preprocess(asString, z.string().min(1, "Name is required").max(200, "Must be 200 characters or fewer")),
  categoryId: optionalId,
  locationId: optionalId,
  brand: optionalText(100),
  model: optionalText(100),
  serialNumber: optionalText(100),
  color: optionalText(50),
  size: optionalText(50),
  condition: z
    .preprocess(asString, z.union([z.enum(CONDITIONS), z.literal("")]))
    .transform((v) => v || null),
  quantity: z
    .preprocess((v) => asString(v) || "1", z.string().regex(/^\d+$/, "Must be a whole number"))
    .transform(Number)
    .pipe(z.number().int().min(1, "Must be at least 1").max(100_000, "That's a lot of them")),
  purchaseDate: z
    .preprocess(asString, z.string())
    .refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && isRealDate(v)), "Enter a valid date")
    .transform((v) => v || null),
  purchasePrice: optionalMoney,
  estValue: optionalMoney,
  notes: optionalText(5000),
});

export type ItemInput = z.output<typeof itemInputSchema>;
export const ITEM_FIELDS = Object.keys(itemInputSchema.shape) as (keyof ItemInput)[];

export type FieldErrors = Partial<Record<keyof ItemInput, string[]>>;

export function parseItemForm(formData: FormData) {
  const raw = Object.fromEntries(ITEM_FIELDS.map((f) => [f, formData.get(f)]));
  const result = itemInputSchema.safeParse(raw);
  if (result.success) return { success: true as const, data: result.data };
  return { success: false as const, errors: z.flattenError(result.error).fieldErrors as FieldErrors };
}
