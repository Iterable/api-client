import { describe, expect, it } from "@jest/globals";

import {
  IterableDateTimeSchema,
  IterableISODateTimeSchema,
} from "../../src/types/common";

describe("Date Schema Transformations", () => {
  const testDate = new Date("2024-12-01T15:30:45.123Z");

  it("should transform to Iterable format (YYYY-MM-DD HH:MM:SS)", () => {
    expect(IterableDateTimeSchema.parse(testDate)).toBe("2024-12-01 15:30:45");
    expect(IterableDateTimeSchema.parse("2024-12-01T15:30:45Z")).toBe(
      "2024-12-01 15:30:45"
    );
  });

  it("should transform to ISO format", () => {
    expect(IterableISODateTimeSchema.parse(testDate)).toBe(
      "2024-12-01T15:30:45.123Z"
    );
  });

  // "YYYY-MM-DD HH:MM:SS" is the format the API documents (in UTC), so zone-less
  // strings must not shift with the machine's time zone
  it("should read zone-less strings as UTC in IterableDateTimeSchema", () => {
    expect(IterableDateTimeSchema.parse("2024-12-01 15:30:45")).toBe(
      "2024-12-01 15:30:45"
    );
    expect(IterableDateTimeSchema.parse("2024-12-01T15:30:45")).toBe(
      "2024-12-01 15:30:45"
    );
    expect(IterableDateTimeSchema.parse("2024-12-01T15:30:45+02:00")).toBe(
      "2024-12-01 13:30:45"
    );
  });

  it("should read zone-less strings as UTC in IterableISODateTimeSchema", () => {
    expect(IterableISODateTimeSchema.parse("2024-12-01 15:30:45")).toBe(
      "2024-12-01T15:30:45.000Z"
    );
    expect(IterableISODateTimeSchema.parse("2024-12-01T15:30:45")).toBe(
      "2024-12-01T15:30:45.000Z"
    );
    expect(IterableISODateTimeSchema.parse("2024-12-01T15:30:45+02:00")).toBe(
      "2024-12-01T13:30:45.000Z"
    );
  });

  it("should reject invalid dates", () => {
    expect(() => IterableDateTimeSchema.parse("invalid")).toThrow();
    expect(() => IterableISODateTimeSchema.parse("invalid")).toThrow();
  });
});
