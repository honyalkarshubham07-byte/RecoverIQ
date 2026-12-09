import { z } from "zod";

export const VISIT_OUTCOMES = [
  "met_borrower",
  "not_home",
  "address_not_found",
  "refused",
  "promise_made",
  "paid_on_spot",
] as const;

export const CALL_OUTCOMES = [
  "connected",
  "no_answer",
  "busy",
  "switched_off",
  "wrong_number",
  "refused",
] as const;

export const visitSchema = z.object({
  outcome: z.enum(VISIT_OUTCOMES),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  accuracy_m: z.number().finite().nonnegative(),
});

export const callLogSchema = z.object({
  outcome: z.enum(CALL_OUTCOMES),
  duration_s: z.number().int().min(0).max(36000),
});

export const noteSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Note cannot be empty.")
    .max(4000, "Note cannot exceed 4000 characters."),
  language: z.enum(["en", "hi", "mr", "kn", "gu"]).default("en"),
});

export const promiseSchema = z.object({
  promised_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date."),
  promised_amount: z
    .number()
    .finite()
    .positive("Amount must be greater than zero."),
});

export const disputeSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Reason must be at least 5 characters.")
    .max(1000, "Reason cannot exceed 1000 characters."),
});

export const collectPaymentSchema = z.object({
  amount: z
    .number()
    .finite()
    .positive("Amount must be greater than zero."),
});
