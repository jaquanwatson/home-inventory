import { z } from "zod";

const asString = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export const locationInputSchema = z.object({
  name: z.preprocess(asString, z.string().min(1, "Name is required").max(100, "Must be 100 characters or fewer")),
  parentId: z
    .preprocess(asString, z.string().regex(/^\d*$/, "Invalid parent"))
    .transform((v) => (v ? Number(v) : null)),
});

export type LocationInput = z.output<typeof locationInputSchema>;
export type LocationFieldErrors = Partial<Record<keyof LocationInput, string[]>>;

export function parseLocationForm(formData: FormData) {
  const result = locationInputSchema.safeParse({ name: formData.get("name"), parentId: formData.get("parentId") });
  if (result.success) return { success: true as const, data: result.data };
  return { success: false as const, errors: z.flattenError(result.error).fieldErrors as LocationFieldErrors };
}
