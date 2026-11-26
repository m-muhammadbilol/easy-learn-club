import { z } from "zod";

// Uzbek phone format regex: +998 followed by 9 digits (spaces, dashes, parentheses allowed)
const UZ_PHONE_REGEX = /^\+?998\s?\(?\d{2}\)?\s?\d{3}[\s-]?\d{2}[\s-]?\d{2}$/;

export const studentRegistrationSchema = z.object({
  sessionId: z.string().min(1, "Session is required"),
  studentName: z
    .string()
    .trim()
    .min(3, "Name must be at least 3 characters")
    .max(80, "Name cannot exceed 80 characters"),
  studentAge: z.coerce
    .number()
    .int("Age must be an integer")
    .min(10, "Minimum age is 10")
    .max(100, "Maximum age is 100"),
  studentPhone: z
    .string()
    .trim()
    .refine(
      (val) => {
        // Strip out whitespace, brackets, hyphens
        const cleaned = val.replace(/[\s\(\)\-]/g, "");
        return (
          UZ_PHONE_REGEX.test(val) ||
          cleaned.length === 9 ||
          cleaned.length === 12 ||
          cleaned.length === 13
        );
      },
      {
        message: "Invalid phone number format. Please provide a valid phone (e.g. +998 90 123 45 67)",
      }
    ),
});

export type StudentRegistrationInput = z.infer<typeof studentRegistrationSchema>;

export const adminLoginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

export const contactOutcomeSchema = z.object({
  applicationId: z.string().min(1),
  contactStatus: z.enum([
    "not_contacted",
    "contacted_successful",
    "contacted_unreachable",
    "follow_up_needed",
  ]),
  internalNotes: z.string().optional(),
});

export type ContactOutcomeInput = z.infer<typeof contactOutcomeSchema>;

export const createSessionSchema = z.object({
  activityId: z.string().min(1),
  titleUz: z.string().min(3),
  titleEn: z.string().min(3),
  format: z.enum(["online", "offline"]),
  level: z.enum([
    "all_levels",
    "beginner",
    "elementary",
    "pre_intermediate",
    "intermediate",
    "upper_intermediate",
    "advanced",
  ]),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  durationMinutes: z.coerce.number().min(30).max(300).default(90),
  locationOrLink: z.string().min(3),
  totalCapacity: z.coerce.number().int().min(1).max(100),
});

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
