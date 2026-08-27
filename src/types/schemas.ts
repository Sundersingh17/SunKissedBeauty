import { z } from 'zod';

export const createBookingSchema = z.object({
  serviceId: z.string().min(1),
  packageId: z.string().optional().nullable(),
  bookingDate: z.string().min(1), // ISO date string, e.g. "2026-08-12"
  startTime: z.string().min(1), // e.g. "10:30 AM"
  notes: z.string().max(1000).optional(),
  promoCode: z.string().optional(),
  giftCardCode: z.string().optional(),
  referralCode: z.string().optional(),
  paymentOption: z.enum(['DEPOSIT', 'FULL']).default('DEPOSIT'),
  customer: z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    email: z.string().email(),
    phone: z.string().optional(), // empty string is fine — this field is optional
  }),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const updateBookingStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED']).optional(),
  paymentStatus: z.enum(['UNPAID', 'DEPOSIT_PAID', 'PAID_IN_FULL', 'REFUNDED']).optional(),
});
export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;

export const contactFormSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  message: z.string().min(1).max(2000),
});
export type ContactFormInput = z.infer<typeof contactFormSchema>;

export const createCheckoutSchema = z.object({
  bookingId: z.string().min(1),
});
export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>;

// --- Admin content management ---

export const serviceInputSchema = z.object({
  name: z.string().min(1),
  description: z.string().max(500).optional(),
  durationMinutes: z.coerce.number().int().min(5).max(600),
  basePrice: z.coerce.number().min(0),
  category: z.string().optional(),
  isActive: z.boolean().default(true),
});
export type ServiceInput = z.infer<typeof serviceInputSchema>;

export const packageInputSchema = z.object({
  name: z.string().min(1),
  type: z.enum(['SILVER', 'GOLD', 'PLATINUM']),
  description: z.string().max(500).optional(),
  price: z.coerce.number().min(0),
  featured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});
export type PackageInput = z.infer<typeof packageInputSchema>;

export const galleryItemInputSchema = z.object({
  title: z.string().min(1),
  imageUrl: z.string().url(),
  category: z.string().optional(),
  isFeatured: z.boolean().default(true),
});
export type GalleryItemInput = z.infer<typeof galleryItemInputSchema>;

export const testimonialInputSchema = z.object({
  customerName: z.string().min(1),
  quote: z.string().min(1).max(500),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  imageUrl: z.string().url().optional().or(z.literal('')),
  approved: z.boolean().default(true),
});
export type TestimonialInput = z.infer<typeof testimonialInputSchema>;

// --- Self-service booking lookup / cancellation ---

export const bookingLookupSchema = z.object({
  bookingId: z.string().min(1),
  email: z.string().email(),
});
export type BookingLookupInput = z.infer<typeof bookingLookupSchema>;

// --- Promo codes ---

export const promoCodeInputSchema = z.object({
  code: z.string().min(2).max(30).transform((v) => v.trim().toUpperCase()),
  type: z.enum(['PERCENT', 'FIXED']),
  value: z.coerce.number().min(0),
  isActive: z.boolean().default(true),
  expiresAt: z.string().optional().nullable(),
  maxUses: z.coerce.number().int().min(1).optional().nullable(),
});
export type PromoCodeInput = z.infer<typeof promoCodeInputSchema>;

export const validatePromoSchema = z.object({
  code: z.string().min(1),
});
export type ValidatePromoInput = z.infer<typeof validatePromoSchema>;

// --- Reschedule ---

export const rescheduleBookingSchema = z.object({
  bookingId: z.string().min(1),
  email: z.string().email(),
  newDate: z.string().min(1),
  newTime: z.string().min(1),
});
export type RescheduleBookingInput = z.infer<typeof rescheduleBookingSchema>;

// --- Staff/admin user management ---

export const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['ADMIN', 'STAFF']),
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.enum(['ADMIN', 'STAFF']).optional(),
  password: z.string().min(8).optional(),
});
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

// --- Gift cards ---

export const giftCardPurchaseSchema = z.object({
  amount: z.coerce.number().min(100).max(100000),
  purchaserName: z.string().min(1),
  purchaserEmail: z.string().email(),
  recipientName: z.string().optional(),
  recipientEmail: z.string().email().optional().or(z.literal('')),
  message: z.string().max(300).optional(),
});
export type GiftCardPurchaseInput = z.infer<typeof giftCardPurchaseSchema>;

export const validateGiftCardSchema = z.object({
  code: z.string().min(1),
});
export type ValidateGiftCardInput = z.infer<typeof validateGiftCardSchema>;
