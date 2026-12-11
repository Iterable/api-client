import { z } from "zod";

/** Unix timestamp for event tracking (API expects int64) */
export const UnixTimestampSchema = z.number().int();

/** ISO datetime string for scheduling (API expects ISO-8601) */
export const ISODateTimeSchema = z.string().datetime();

/** Flexible timestamp for responses (API returns various formats) */
export const FlexibleTimestampSchema = z.union([
  z.string().min(1),
  z.number().finite(),
]);

/**
 * Iterable date-times without a zone (e.g. its own "YYYY-MM-DD HH:MM:SS") are UTC,
 * but `new Date()` reads them as machine-local time, so parse those as UTC.
 * Surrounding whitespace is trimmed before matching, and any other string is
 * parsed by `new Date()` as before.
 */
const ZONELESS_DATE_TIME =
  /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;
const toUtcDate = (val: Date | string): Date => {
  if (val instanceof Date) {
    return val;
  }
  const trimmed = val.trim();
  return new Date(
    ZONELESS_DATE_TIME.test(trimmed) ? `${trimmed.replace(" ", "T")}Z` : val
  );
};

/** Parses once, rejects an invalid result through Zod, and passes on the same Date to format */
const IterableDateSchema = z
  .union([z.date(), z.string()])
  .transform((val, ctx) => {
    const date = toUtcDate(val);
    if (isNaN(date.getTime())) {
      ctx.addIssue({ code: "custom", message: "Invalid date string" });
      return z.NEVER;
    }
    return date;
  });

/** Accepts Date objects or date strings (zone-less date-times with a space or T separator are UTC), converts to YYYY-MM-DD HH:MM:SS format in UTC for most Iterable endpoints */
export const IterableDateTimeSchema = IterableDateSchema.transform((date) =>
  date
    .toISOString()
    .replace("T", " ")
    .replace(/\.\d{3}Z$/, "")
);

/** Accepts Date objects or date strings (zone-less date-times with a space or T separator are UTC), converts to ISO-8601 format for scheduling endpoints */
export const IterableISODateTimeSchema = IterableDateSchema.transform((date) =>
  date.toISOString()
);

export type UnixTimestamp = z.infer<typeof UnixTimestampSchema>;
export type ISODateTime = z.infer<typeof ISODateTimeSchema>;
export type FlexibleTimestamp = z.infer<typeof FlexibleTimestampSchema>;
export type IterableDateTime = z.infer<typeof IterableDateTimeSchema>;
export type IterableISODateTime = z.infer<typeof IterableISODateTimeSchema>;

// Error response codes returned by Iterable API (from official API docs)
export const IterableErrorResponseCodeSchema = z.enum([
  "BadApiKey",
  "BadAuthorizationHeader",
  "BadJsonBody",
  "BadParams",
  "BatchTooLarge",
  "DatabaseError",
  "EmailAlreadyExists",
  "ExternalKeyConflict",
  "Forbidden",
  "ForbiddenParamsError",
  "ForgottenUserError",
  "GenericError",
  "InvalidEmailAddressError",
  "InvalidJwtPayload",
  "InvalidUserIdError",
  "JwtUserIdentifiersMismatched",
  "NotFound",
  "QueueEmailError",
  "RateLimitExceeded",
  "RequestFieldsTypesMismatched",
  "Unauthorized",
  "UniqueFieldsLimitExceeded",
  "UnknownEmailError",
  "UnknownUserIdError",
  "UserIdAlreadyExists",
]);

export type IterableErrorResponseCode = z.infer<
  typeof IterableErrorResponseCodeSchema
>;

// All response codes (success + error codes)
export const IterableResponseCodeSchema = z.union([
  z.literal("Success"),
  IterableErrorResponseCodeSchema,
]);

export type IterableResponseCode = z.infer<typeof IterableResponseCodeSchema>;

// Success response for operations that return only success confirmation (create, update, delete)
// HTTP errors are thrown as exceptions by the base client, so methods only return success responses
export const IterableSuccessResponseSchema = z.object({
  msg: z.string(),
  code: z.literal("Success"),
  params: z.record(z.string(), z.unknown()).nullable().optional(),
});

export type IterableSuccessResponse = z.infer<
  typeof IterableSuccessResponseSchema
>;

// Error response structure (used for validation in error handling, not method return types)
// Note: Iterable sometimes returns "Success" code even for error responses
export const IterableErrorResponseSchema = z.object({
  msg: z.string(),
  code: z.union([IterableErrorResponseCodeSchema, z.literal("Success")]),
  params: z.record(z.string(), z.unknown()).nullable().optional(),
});

export type IterableErrorResponse = z.infer<typeof IterableErrorResponseSchema>;

export const IterableConfigSchema = z.object({
  apiKey: z.string(),
  baseUrl: z.url(),
  timeout: z.number().optional(),
  debug: z.boolean().optional(),
  debugVerbose: z.boolean().optional(),
  customHeaders: z.record(z.string(), z.string()).optional(),
});

export type IterableConfig = z.infer<typeof IterableConfigSchema>;

/**
 * Sorting parameters for paginated endpoints
 * @template TFields - Union of field names that can be sorted on
 */
export type SortParam<TFields extends string> = {
  field: TFields;
  direction?: "asc" | "desc";
};

/**
 * Creates a Zod schema for sort parameters
 * @template TFields - Union of field names that can be sorted on
 */
export function createSortParamSchema<TFields extends string>(
  fields: readonly TFields[]
) {
  return z
    .object({
      field: z.enum(fields as [TFields, ...TFields[]]),
      direction: z.enum(["asc", "desc"]).optional(),
    })
    .optional()
    .describe("Sort field with optional direction");
}

/**
 * Formats a sort parameter object into the API's string format
 * @param sort - Sort parameter object or undefined
 * @returns Formatted sort string (e.g., "-createdAt", "+name", "id") or undefined
 */
export function formatSortParam<TFields extends string>(
  sort: SortParam<TFields> | undefined
): string | undefined {
  if (!sort) return undefined;
  const prefix = sort.direction === "desc" ? "-" : "";
  return `${prefix}${sort.field}`;
}
