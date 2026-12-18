import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// 1. Admin users and roles
export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  displayName: text('display_name'),
  role: text('role').notNull().default('owner'), // 'owner' | 'manager' | 'staff'
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Services
export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  shortDescription: text('short_description').notNull(),
  fullDescription: text('full_description').notNull(),
  imageUrl: text('image_url'),
  isStockImage: boolean('is_stock_image').notNull().default(true),
  isActive: boolean('is_active').notNull().default(true),
  isFeatured: boolean('is_featured').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 3. Service pricing
export const servicePricing = pgTable('service_pricing', {
  id: serial('id').primaryKey(),
  serviceId: integer('service_id').references(() => services.id, { onDelete: 'set null' }),
  serviceName: text('service_name').notNull(),
  shortDescription: text('short_description').notNull(),
  vehicleCategory: text('vehicle_category').notNull().default('All Vehicles'),
  priceLabel: text('price_label').notNull().default('CONTACT FOR PRICE'),
  isQuotationBased: boolean('is_quotation_based').notNull().default(true),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 4. Reservations
export const reservations = pgTable('reservations', {
  id: serial('id').primaryKey(),
  bookingToken: text('booking_token').notNull().unique(),
  customerName: text('customer_name').notNull(),
  mobileNumber: text('mobile_number').notNull(),
  vehicleType: text('vehicle_type').notNull(),
  registrationNumber: text('registration_number').notNull(),
  vehicleBrandModel: text('vehicle_brand_model').notNull(),
  serviceId: integer('service_id').references(() => services.id, { onDelete: 'set null' }),
  serviceName: text('service_name').notNull(),
  bookingDate: text('booking_date').notNull(), // YYYY-MM-DD
  slotId: integer('slot_id').references(() => appointmentSlots.id, { onDelete: 'set null' }),
  timeSlotLabel: text('time_slot_label').notNull(),
  additionalInstructions: text('additional_instructions'),
  status: text('status').notNull().default('Pending'), // 'Pending' | 'Confirmed' | 'In Progress' | 'Completed' | 'Cancelled'
  adminNotes: text('admin_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 5. Booking tokens & atomic sequence counter
export const tokenCounters = pgTable('token_counters', {
  counterKey: text('counter_key').primaryKey(), // e.g. 'BOOKING-2026' or 'ENQUIRY-2026'
  lastNumber: integer('last_number').notNull().default(0),
});

export const bookingTokens = pgTable('booking_tokens', {
  id: serial('id').primaryKey(),
  tokenCode: text('token_code').notNull().unique(),
  reservationId: integer('reservation_id')
    .notNull()
    .unique()
    .references(() => reservations.id, { onDelete: 'cascade' }),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
});

// 6. Appointment slots
export const appointmentSlots = pgTable('appointment_slots', {
  id: serial('id').primaryKey(),
  slotLabel: text('slot_label').notNull(),
  startTime: text('start_time').notNull(), // HH:MM (24h)
  endTime: text('end_time').notNull(), // HH:MM (24h)
  maxCapacity: integer('max_capacity').notNull().default(2),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

// 7. Appointment capacity & schedule overrides
export const appointmentCapacity = pgTable('appointment_capacity', {
  id: serial('id').primaryKey(),
  dailyMaxCapacity: integer('daily_max_capacity').notNull().default(14),
  defaultSlotCapacity: integer('default_slot_capacity').notNull().default(2),
  fridayClosed: boolean('friday_closed').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const businessHolidays = pgTable('business_holidays', {
  id: serial('id').primaryKey(),
  holidayDate: text('holiday_date').notNull().unique(), // YYYY-MM-DD
  reason: text('reason').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const blockedSlots = pgTable('blocked_slots', {
  id: serial('id').primaryKey(),
  blockDate: text('block_date').notNull(), // YYYY-MM-DD
  slotId: integer('slot_id')
    .notNull()
    .references(() => appointmentSlots.id, { onDelete: 'cascade' }),
  reason: text('reason'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 8. Customer enquiries (Quotes & Contact Enquiries)
export const customerEnquiries = pgTable('customer_enquiries', {
  id: serial('id').primaryKey(),
  referenceCode: text('reference_code').notNull().unique(),
  enquiryType: text('enquiry_type').notNull().default('contact'), // 'contact' | 'quote'
  customerName: text('customer_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email'),
  vehicleModel: text('vehicle_model').notNull(),
  requiredService: text('required_service').notNull(),
  additionalRequirements: text('additional_requirements'),
  status: text('status').notNull().default('New'), // 'New' | 'Contacted' | 'Quoted' | 'Closed'
  adminNotes: text('admin_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 9. Gallery photographs
export const galleryItems = pgTable('gallery_items', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  imageUrl: text('image_url').notNull(),
  beforeImageUrl: text('before_image_url'),
  altText: text('alt_text').notNull(),
  caption: text('caption'),
  isAuthenticWork: boolean('is_authentic_work').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  isVisible: boolean('is_visible').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 10. Customer testimonials
export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  customerName: text('customer_name').notNull(),
  vehicleInfo: text('vehicle_info'),
  rating: integer('rating').notNull().default(5),
  quote: text('quote').notNull(),
  source: text('source').notNull().default('Verified Customer'),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 11. Business settings
export const businessSettings = pgTable('business_settings', {
  id: serial('id').primaryKey(),
  settingKey: text('setting_key').notNull().unique(),
  settingValue: text('setting_value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
