import { z } from 'zod';
import { validationError } from './errors';

const id = z.int().positive();
const idFromText = z.coerce.number().int().positive();
const title = z.string().trim().min(1).max(120);
const amountCents = z.int().min(0).max(1_000_000_000);
const expectedCloseDate = z.iso.date().nullable();
const contactId = id.nullable();
const sort = z.enum(['updated_desc', 'amount_desc', 'amount_asc', 'close_date_asc']);

export const schemas = {
  idParams: z.object({ id: idFromText }),
  dealFilters: z.strictObject({
    status: z.enum(['open', 'won', 'lost']).optional(),
    stageId: idFromText.optional(),
    ownerId: idFromText.optional(),
    q: z.string().trim().max(100).optional(),
    sort: sort.default('updated_desc'),
  }),
  createDeal: z.strictObject({
    title,
    companyId: id,
    contactId: contactId.optional(),
    ownerId: id,
    stageId: id,
    amountCents,
    expectedCloseDate: expectedCloseDate.optional(),
  }),
  updateDeal: z
    .strictObject({ title, ownerId: id, stageId: id, amountCents, expectedCloseDate, contactId })
    .partial()
    .refine((body) => Object.keys(body).length > 0, 'At least one field is required'),
  moveDeal: z.strictObject({ stageId: id }),
  createActivity: z.strictObject({
    type: z.enum(['note', 'call', 'email', 'meeting']),
    body: z.string().trim().min(1).max(2000),
    occurredAt: z.iso.datetime().optional(),
  }),
  revenueQuery: z.strictObject({ year: z.coerce.number().int().min(2000).max(2100).optional() }),
};

export type DealFilters = z.infer<typeof schemas.dealFilters>;

// Returns the parsed value or throws a 400 that lists every problem as "field: message".
export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const details = result.error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
  const summary = details.map(({ path, message }) => (path ? `${path}: ${message}` : message));
  throw validationError(summary.join('; '), details);
}
