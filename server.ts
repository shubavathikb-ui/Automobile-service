import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  adminUsers,
  appointmentCapacity,
  appointmentSlots,
  blockedSlots,
  bookingTokens,
  businessHolidays,
  businessSettings,
  customerEnquiries,
  galleryItems,
  reservations,
  servicePricing,
  services,
  testimonials,
  tokenCounters,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { requireAdmin, requireFirebaseAuth, type AuthRequest } from './src/middleware/auth.ts';
import { RESERVATION_STATUSES } from './src/lib/constants.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '3mb' }));

// Helper: Get today's date YYYY-MM-DD in Asia/Kolkata (IST)
function getIstToday(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

function getDayOfWeekFromYmd(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay(); // 0=Sun, 1=Mon, ..., 5=Fri, 6=Sat
}

function isValidYmd(ymd: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function normalizePhone(raw: string): string {
  return raw.replace(/[\s\-()]/g, '').trim();
}

function isValidPhone(raw: string): boolean {
  const cleaned = normalizePhone(raw);
  return /^\+?\d{10,15}$/.test(cleaned);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isSafeImageUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/images/')) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[a-z0-9+/=]+$/i.test(trimmed)) return true;
  return false;
}

function isSafeExternalUrl(url: string): boolean {
  if (!url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 64);
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// SEO: robots.txt and sitemap.xml
app.get('/robots.txt', (req, res) => {
  const origin = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`,
  );
});

app.get('/sitemap.xml', (req, res) => {
  const origin = (process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const urls = ['/', '/services', '/price-list', '/gallery', '/reviews-contact'];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${origin}${u}</loc>
    <changefreq>weekly</changefreq>
    <priority>${u === '/' ? '1.0' : '0.8'}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`;
  res.type('application/xml').send(xml);
});

// Public bootstrap data
app.get('/api/public/bootstrap', async (_req, res) => {
  try {
    await ensureSeeded();

    const [
      activeServices,
      activePricing,
      visibleGallery,
      publishedTestimonials,
      settingsRows,
      capacityRows,
    ] = await Promise.all([
      db.select().from(services).where(eq(services.isActive, true)).orderBy(asc(services.sortOrder), asc(services.id)),
      db
        .select()
        .from(servicePricing)
        .where(eq(servicePricing.isActive, true))
        .orderBy(asc(servicePricing.sortOrder), asc(servicePricing.id)),
      db
        .select()
        .from(galleryItems)
        .where(eq(galleryItems.isVisible, true))
        .orderBy(asc(galleryItems.sortOrder), asc(galleryItems.id)),
      db
        .select()
        .from(testimonials)
        .where(eq(testimonials.isPublished, true))
        .orderBy(desc(testimonials.createdAt)),
      db.select().from(businessSettings),
      db.select().from(appointmentCapacity).limit(1),
    ]);

    const settings: Record<string, string> = {};
    for (const row of settingsRows) {
      settings[row.settingKey] = row.settingValue;
    }

    res.json({
      services: activeServices,
      pricing: activePricing,
      gallery: visibleGallery,
      testimonials: publishedTestimonials,
      settings,
      capacity: capacityRows[0] ?? null,
      istToday: getIstToday(),
    });
  } catch (error) {
    console.error('Failed to load public bootstrap data:', error);
    res.status(500).json({ error: 'Unable to load service data. Please try again shortly.' });
  }
});

// Public appointment slot availability (no customer PII exposed)
app.get('/api/availability', async (req, res) => {
  try {
    await ensureSeeded();
    const dateParam = typeof req.query.date === 'string' ? req.query.date.trim() : getIstToday();
    if (!isValidYmd(dateParam)) {
      res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD.' });
      return;
    }

    const istToday = getIstToday();
    if (dateParam < istToday) {
      res.json({
        date: dateParam,
        isAvailable: false,
        closedReason: 'Appointments cannot be scheduled in the past.',
        dailyUsed: 0,
        dailyMax: 0,
        slots: [],
      });
      return;
    }

    const [capRow] = await db.select().from(appointmentCapacity).limit(1);
    const fridayClosed = capRow ? capRow.fridayClosed : true;
    const dailyMax = capRow ? capRow.dailyMaxCapacity : 0;

    if (fridayClosed && getDayOfWeekFromYmd(dateParam) === 5) {
      res.json({
        date: dateParam,
        isAvailable: false,
        closedReason: 'XYZ Automobile Service Centre is CLOSED on Fridays. Please choose Saturday–Thursday.',
        dailyUsed: 0,
        dailyMax,
        slots: [],
      });
      return;
    }

    const [holiday] = await db
      .select()
      .from(businessHolidays)
      .where(eq(businessHolidays.holidayDate, dateParam))
      .limit(1);

    if (holiday) {
      res.json({
        date: dateParam,
        isAvailable: false,
        closedReason: `Workshop closed on ${dateParam}: ${holiday.reason}`,
        dailyUsed: 0,
        dailyMax,
        slots: [],
      });
      return;
    }

    if (dailyMax <= 0) {
      res.json({
        date: dateParam,
        isAvailable: false,
        closedReason: 'Daily appointment capacity is currently closed by the administrator.',
        dailyUsed: 0,
        dailyMax: 0,
        slots: [],
      });
      return;
    }

    const [allSlots, dayBlocks, activeReservations] = await Promise.all([
      db.select().from(appointmentSlots).where(eq(appointmentSlots.isActive, true)).orderBy(asc(appointmentSlots.sortOrder), asc(appointmentSlots.id)),
      db.select().from(blockedSlots).where(eq(blockedSlots.blockDate, dateParam)),
      db
        .select({ slotId: reservations.slotId })
        .from(reservations)
        .where(
          and(
            eq(reservations.bookingDate, dateParam),
            inArray(reservations.status, ['Pending', 'Confirmed', 'In Progress']),
          ),
        ),
    ]);

    const blockedSet = new Set(dayBlocks.map((b) => b.slotId));
    const slotUsage = new Map<number, number>();
    for (const r of activeReservations) {
      if (r.slotId !== null) {
        slotUsage.set(r.slotId, (slotUsage.get(r.slotId) ?? 0) + 1);
      }
    }

    const dailyUsed = activeReservations.length;
    const dailyRemaining = Math.max(0, dailyMax - dailyUsed);

    // Filter out past time slots if booking for today in IST
    let currentIstMinutes = -1;
    if (dateParam === istToday) {
      const nowParts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(new Date());
      const hh = Number(nowParts.find((p) => p.type === 'hour')?.value ?? '0');
      const mm = Number(nowParts.find((p) => p.type === 'minute')?.value ?? '0');
      currentIstMinutes = hh * 60 + mm;
    }

    const slots = allSlots.map((slot) => {
      const used = slotUsage.get(slot.id) ?? 0;
      const isBlocked = blockedSet.has(slot.id);
      const [sh, sm] = slot.startTime.split(':').map(Number);
      const slotStartMinutes = sh * 60 + sm;
      const isPastToday = currentIstMinutes >= 0 && slotStartMinutes <= currentIstMinutes + 15;
      const remaining = isBlocked || isPastToday || dailyRemaining <= 0 ? 0 : Math.max(0, slot.maxCapacity - used);

      return {
        id: slot.id,
        slotLabel: slot.slotLabel,
        startTime: slot.startTime,
        endTime: slot.endTime,
        maxCapacity: slot.maxCapacity,
        remaining,
        isAvailable: remaining > 0,
        unavailableReason: isBlocked
          ? 'Blocked by workshop'
          : isPastToday
            ? 'Slot elapsed'
            : dailyRemaining <= 0
              ? 'Daily limit reached'
              : remaining <= 0
                ? 'Fully booked'
                : null,
      };
    });

    res.json({
      date: dateParam,
      isAvailable: dailyRemaining > 0 && slots.some((s) => s.isAvailable),
      closedReason: dailyRemaining <= 0 ? 'All appointment bays for this date are currently reserved.' : null,
      dailyUsed,
      dailyMax,
      slots,
    });
  } catch (error) {
    console.error('Failed to check slot availability:', error);
    res.status(500).json({ error: 'Unable to verify slot availability right now.' });
  }
});

// Create reservation + atomic concurrency-safe server token generation
app.post('/api/reservations', async (req, res) => {
  try {
    await ensureSeeded();

    const customerName = sanitizeText(req.body?.customerName, 100);
    const mobileRaw = sanitizeText(req.body?.mobileNumber, 24);
    const vehicleType = sanitizeText(req.body?.vehicleType, 50);
    const registrationNumber = sanitizeText(req.body?.registrationNumber, 24).toUpperCase();
    const vehicleBrandModel = sanitizeText(req.body?.vehicleBrandModel, 100);
    const serviceId = Number(req.body?.serviceId);
    const bookingDate = sanitizeText(req.body?.bookingDate, 10);
    const slotId = Number(req.body?.slotId);
    const additionalInstructions = sanitizeText(req.body?.additionalInstructions, 500);

    if (customerName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidPhone(mobileRaw)) {
      res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      return;
    }
    if (!vehicleType) {
      res.status(400).json({ error: 'Please select a vehicle type.' });
      return;
    }
    if (registrationNumber.length < 4) {
      res.status(400).json({ error: 'Please enter a valid vehicle registration number (e.g. KA 18 AB 1234).' });
      return;
    }
    if (vehicleBrandModel.length < 2) {
      res.status(400).json({ error: 'Please enter your vehicle brand and model.' });
      return;
    }
    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      res.status(400).json({ error: 'Please select a valid service.' });
      return;
    }
    if (!isValidYmd(bookingDate)) {
      res.status(400).json({ error: 'Please select a valid appointment date.' });
      return;
    }
    if (!Number.isInteger(slotId) || slotId <= 0) {
      res.status(400).json({ error: 'Please select an available time slot.' });
      return;
    }

    const istToday = getIstToday();
    if (bookingDate < istToday) {
      res.status(400).json({ error: 'Booking date cannot be in the past.' });
      return;
    }

    const mobileNumber = normalizePhone(mobileRaw);

    const created = await db.transaction(async (tx) => {
      // Serialize concurrent booking checks per date using PostgreSQL transaction advisory lock
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${bookingDate}))`);

      const [capRow] = await tx.select().from(appointmentCapacity).limit(1);
      if (!capRow || capRow.dailyMaxCapacity <= 0) {
        throw Object.assign(new Error('Appointment schedule capacity has not been opened yet.'), { status: 409 });
      }

      if ((capRow.fridayClosed ?? true) && getDayOfWeekFromYmd(bookingDate) === 5) {
        throw Object.assign(
          new Error('XYZ Automobile Service Centre is CLOSED on Fridays. Please choose another day.'),
          { status: 400 },
        );
      }

      const [holiday] = await tx
        .select()
        .from(businessHolidays)
        .where(eq(businessHolidays.holidayDate, bookingDate))
        .limit(1);
      if (holiday) {
        throw Object.assign(new Error(`Workshop is closed on ${bookingDate} (${holiday.reason}).`), { status: 409 });
      }

      const [serviceRow] = await tx
        .select()
        .from(services)
        .where(and(eq(services.id, serviceId), eq(services.isActive, true)))
        .limit(1);
      if (!serviceRow) {
        throw Object.assign(new Error('Selected service is currently unavailable.'), { status: 400 });
      }

      const [slotRow] = await tx
        .select()
        .from(appointmentSlots)
        .where(and(eq(appointmentSlots.id, slotId), eq(appointmentSlots.isActive, true)))
        .limit(1);
      if (!slotRow || slotRow.maxCapacity <= 0) {
        throw Object.assign(new Error('Selected time slot is unavailable.'), { status: 409 });
      }

      const [blocked] = await tx
        .select()
        .from(blockedSlots)
        .where(and(eq(blockedSlots.blockDate, bookingDate), eq(blockedSlots.slotId, slotId)))
        .limit(1);
      if (blocked) {
        throw Object.assign(new Error('Selected time slot has been blocked by the workshop.'), { status: 409 });
      }

      if (bookingDate === istToday) {
        const nowParts = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).formatToParts(new Date());
        const hh = Number(nowParts.find((p) => p.type === 'hour')?.value ?? '0');
        const mm = Number(nowParts.find((p) => p.type === 'minute')?.value ?? '0');
        const [sh, sm] = slotRow.startTime.split(':').map(Number);
        if (sh * 60 + sm <= hh * 60 + mm + 15) {
          throw Object.assign(new Error('This time slot for today has already passed. Please choose a later slot.'), {
            status: 409,
          });
        }
      }

      const existingForDay = await tx
        .select()
        .from(reservations)
        .where(
          and(
            eq(reservations.bookingDate, bookingDate),
            inArray(reservations.status, ['Pending', 'Confirmed', 'In Progress']),
          ),
        );

      if (existingForDay.length >= capRow.dailyMaxCapacity) {
        throw Object.assign(new Error('Daily workshop capacity is full for the selected date.'), { status: 409 });
      }

      const slotBookings = existingForDay.filter((r) => r.slotId === slotId);
      if (slotBookings.length >= slotRow.maxCapacity) {
        throw Object.assign(new Error('This time slot is now full. Please pick another slot.'), { status: 409 });
      }

      const duplicate = slotBookings.find(
        (r) => r.mobileNumber === mobileNumber && r.registrationNumber === registrationNumber,
      );
      if (duplicate) {
        throw Object.assign(
          new Error(`An active reservation (${duplicate.bookingToken}) already exists for this vehicle and slot.`),
          { status: 409 },
        );
      }

      const year = bookingDate.slice(0, 4);
      const counterKey = `BOOKING-${year}`;
      const counterRows = await tx
        .insert(tokenCounters)
        .values({ counterKey, lastNumber: 1 })
        .onConflictDoUpdate({
          target: tokenCounters.counterKey,
          set: { lastNumber: sql`${tokenCounters.lastNumber} + 1` },
        })
        .returning();

      const seq = counterRows[0].lastNumber;
      const bookingToken = `AUTO-${year}-${String(seq).padStart(4, '0')}`;

      const [insertedReservation] = await tx
        .insert(reservations)
        .values({
          bookingToken,
          customerName,
          mobileNumber,
          vehicleType,
          registrationNumber,
          vehicleBrandModel,
          serviceId: serviceRow.id,
          serviceName: serviceRow.name,
          bookingDate,
          slotId: slotRow.id,
          timeSlotLabel: slotRow.slotLabel,
          additionalInstructions: additionalInstructions || null,
          status: 'Pending',
        })
        .returning();

      await tx.insert(bookingTokens).values({
        tokenCode: bookingToken,
        reservationId: insertedReservation.id,
      });

      return insertedReservation;
    });

    res.status(201).json({ reservation: created });
  } catch (error: unknown) {
    const status = typeof error === 'object' && error !== null && 'status' in error ? Number((error as { status: number }).status) : 500;
    const message =
      status < 500 && error instanceof Error
        ? error.message
        : 'Unable to complete your reservation right now. Please try again or call us directly.';
    if (status >= 500) {
      console.error('Reservation creation failed:', error);
    }
    res.status(status).json({ error: message });
  }
});

// Public enquiry & quotation submission
app.post('/api/enquiries', async (req, res) => {
  try {
    await ensureSeeded();

    const enquiryType = req.body?.enquiryType === 'quote' ? 'quote' : 'contact';
    const customerName = sanitizeText(req.body?.customerName, 100);
    const phoneRaw = sanitizeText(req.body?.phone, 24);
    const email = sanitizeText(req.body?.email, 120);
    const vehicleModel = sanitizeText(req.body?.vehicleModel, 100);
    const requiredService = sanitizeText(req.body?.requiredService, 120);
    const additionalRequirements = sanitizeText(req.body?.additionalRequirements, 1000);

    if (customerName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidPhone(phoneRaw)) {
      res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
      return;
    }
    if (email && !isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
      return;
    }
    if (vehicleModel.length < 2) {
      res.status(400).json({ error: 'Please enter your vehicle brand and model.' });
      return;
    }
    if (requiredService.length < 2) {
      res.status(400).json({ error: 'Please specify the required service.' });
      return;
    }

    const created = await db.transaction(async (tx) => {
      const year = getIstToday().slice(0, 4);
      const counterKey = `ENQUIRY-${year}`;
      const counterRows = await tx
        .insert(tokenCounters)
        .values({ counterKey, lastNumber: 1 })
        .onConflictDoUpdate({
          target: tokenCounters.counterKey,
          set: { lastNumber: sql`${tokenCounters.lastNumber} + 1` },
        })
        .returning();

      const seq = counterRows[0].lastNumber;
      const referenceCode = `ENQ-${year}-${String(seq).padStart(4, '0')}`;

      const [row] = await tx
        .insert(customerEnquiries)
        .values({
          referenceCode,
          enquiryType,
          customerName,
          phone: normalizePhone(phoneRaw),
          email: email || null,
          vehicleModel,
          requiredService,
          additionalRequirements: additionalRequirements || null,
          status: 'New',
        })
        .returning();

      return row;
    });

    res.status(201).json({ enquiry: created });
  } catch (error) {
    console.error('Failed to save enquiry:', error);
    res.status(500).json({ error: 'Unable to submit your enquiry right now. Please try WhatsApp or call us.' });
  }
});

// ========================
// ADMIN AUTHENTICATION & RBAC
// ========================
app.get('/api/admin/session', requireFirebaseAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const uid = req.user!.uid;
    const email = (req.user!.email ?? '').toLowerCase();

    const allAdmins = await db.select().from(adminUsers);
    const totalAdmins = allAdmins.length;

    let adminRow = allAdmins.find((a) => a.uid === uid);
    if (!adminRow && email) {
      adminRow = allAdmins.find((a) => a.email.toLowerCase() === email);
      if (adminRow) {
        const [updated] = await db
          .update(adminUsers)
          .set({ uid, displayName: req.user!.name ?? adminRow.displayName, updatedAt: new Date() })
          .where(eq(adminUsers.id, adminRow.id))
          .returning();
        adminRow = updated;
      }
    }

    res.json({
      authenticated: true,
      user: {
        uid,
        email: req.user!.email ?? '',
        name: req.user!.name ?? '',
      },
      isAdmin: Boolean(adminRow && adminRow.isActive),
      admin: adminRow && adminRow.isActive ? adminRow : null,
      canClaimFirstOwner: totalAdmins === 0,
    });
  } catch (error) {
    console.error('Admin session check failed:', error);
    res.status(500).json({ error: 'Unable to check administrator session.' });
  }
});

app.post('/api/admin/claim', requireFirebaseAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const uid = req.user!.uid;
    const email = (req.user!.email ?? '').toLowerCase();
    const displayName = req.user!.name ?? null;

    if (!email) {
      res.status(400).json({ error: 'A verified Google email address is required.' });
      return;
    }

    const claimed = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('admin_owner_claim'))`);
      const existing = await tx.select().from(adminUsers);
      if (existing.length > 0) {
        throw Object.assign(new Error('An owner account has already been configured for this workshop.'), { status: 403 });
      }
      const [inserted] = await tx
        .insert(adminUsers)
        .values({
          uid,
          email,
          displayName,
          role: 'owner',
          isActive: true,
        })
        .returning();
      return inserted;
    });

    res.status(201).json({ admin: claimed });
  } catch (error: unknown) {
    const status = typeof error === 'object' && error !== null && 'status' in error ? Number((error as { status: number }).status) : 500;
    const message = status < 500 && error instanceof Error ? error.message : 'Unable to claim owner access.';
    res.status(status).json({ error: message });
  }
});

// ========================
// PROTECTED ADMIN ROUTES
// ========================
app.get('/api/admin/overview', requireFirebaseAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const istToday = getIstToday();
    const [allReservations, allEnquiries] = await Promise.all([
      db.select().from(reservations).orderBy(desc(reservations.createdAt)),
      db.select().from(customerEnquiries).orderBy(desc(customerEnquiries.createdAt)),
    ]);

    const stats = {
      totalReservations: allReservations.length,
      todayReservations: allReservations.filter((r) => r.bookingDate === istToday).length,
      pendingReservations: allReservations.filter((r) => r.status === 'Pending').length,
      confirmedReservations: allReservations.filter((r) => r.status === 'Confirmed').length,
      inProgressReservations: allReservations.filter((r) => r.status === 'In Progress').length,
      completedReservations: allReservations.filter((r) => r.status === 'Completed').length,
      cancelledReservations: allReservations.filter((r) => r.status === 'Cancelled').length,
      newEnquiries: allEnquiries.filter((e) => e.status === 'New').length,
      totalEnquiries: allEnquiries.length,
    };

    res.json({
      stats,
      istToday,
      recentReservations: allReservations.slice(0, 6),
      recentEnquiries: allEnquiries.slice(0, 6),
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load dashboard overview.' });
  }
});

// Reservations management
app.get('/api/admin/reservations', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const conditions = [];
    if (status && status !== 'All') {
      conditions.push(eq(reservations.status, status));
    }
    if (date && isValidYmd(date)) {
      conditions.push(eq(reservations.bookingDate, date));
    }
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(reservations.bookingToken, pattern),
          ilike(reservations.mobileNumber, pattern),
          ilike(reservations.customerName, pattern),
          ilike(reservations.registrationNumber, pattern),
        ),
      );
    }

    const rows = await db
      .select()
      .from(reservations)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(reservations.bookingDate), desc(reservations.createdAt));

    res.json({ reservations: rows });
  } catch (error) {
    console.error('Fetch reservations failed:', error);
    res.status(500).json({ error: 'Unable to load reservations.' });
  }
});

app.patch('/api/admin/reservations/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid reservation ID.' });
      return;
    }

    const updates: Partial<{ status: string; adminNotes: string | null; updatedAt: Date }> = {
      updatedAt: new Date(),
    };

    if (typeof req.body?.status === 'string') {
      if (!RESERVATION_STATUSES.includes(req.body.status as (typeof RESERVATION_STATUSES)[number])) {
        res.status(400).json({ error: 'Invalid reservation status.' });
        return;
      }
      updates.status = req.body.status;
    }

    if (req.body?.adminNotes !== undefined) {
      updates.adminNotes = sanitizeText(req.body.adminNotes, 500) || null;
    }

    const [updated] = await db
      .update(reservations)
      .set(updates)
      .where(eq(reservations.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }
    res.json({ reservation: updated });
  } catch (error) {
    console.error('Update reservation failed:', error);
    res.status(500).json({ error: 'Unable to update reservation.' });
  }
});

// Enquiries management
app.get('/api/admin/enquiries', requireFirebaseAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const rows = await db.select().from(customerEnquiries).orderBy(desc(customerEnquiries.createdAt));
    res.json({ enquiries: rows });
  } catch (error) {
    console.error('Fetch enquiries failed:', error);
    res.status(500).json({ error: 'Unable to load customer enquiries.' });
  }
});

app.patch('/api/admin/enquiries/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid enquiry ID.' });
      return;
    }
    const allowedStatuses = ['New', 'Contacted', 'Quoted', 'Closed'];
    const updates: Partial<{ status: string; adminNotes: string | null; updatedAt: Date }> = {
      updatedAt: new Date(),
    };
    if (typeof req.body?.status === 'string') {
      if (!allowedStatuses.includes(req.body.status)) {
        res.status(400).json({ error: 'Invalid enquiry status.' });
        return;
      }
      updates.status = req.body.status;
    }
    if (req.body?.adminNotes !== undefined) {
      updates.adminNotes = sanitizeText(req.body.adminNotes, 500) || null;
    }

    const [updated] = await db
      .update(customerEnquiries)
      .set(updates)
      .where(eq(customerEnquiries.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    res.json({ enquiry: updated });
  } catch (error) {
    console.error('Update enquiry failed:', error);
    res.status(500).json({ error: 'Unable to update enquiry.' });
  }
});

// Services management
app.get('/api/admin/services', requireFirebaseAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const rows = await db.select().from(services).orderBy(asc(services.sortOrder), asc(services.id));
    res.json({ services: rows });
  } catch (error) {
    console.error('Admin services fetch failed:', error);
    res.status(500).json({ error: 'Unable to load services.' });
  }
});

app.post('/api/admin/services', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const name = sanitizeText(req.body?.name, 100);
    const category = sanitizeText(req.body?.category, 60) || 'Detailing & Care';
    const shortDescription = sanitizeText(req.body?.shortDescription, 300);
    const fullDescription = sanitizeText(req.body?.fullDescription, 1500) || shortDescription;
    const imageUrl = sanitizeText(req.body?.imageUrl, 2_000_000) || null;
    const isStockImage = Boolean(req.body?.isStockImage);
    const isActive = req.body?.isActive !== false;
    const isFeatured = Boolean(req.body?.isFeatured);
    const sortOrder = Number(req.body?.sortOrder) || 0;

    if (name.length < 2 || shortDescription.length < 5) {
      res.status(400).json({ error: 'Service name and short description are required.' });
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Invalid service photograph URL format.' });
      return;
    }

    const slug = `${slugify(name)}-${Date.now().toString(36)}`;
    const [created] = await db
      .insert(services)
      .values({
        slug,
        name,
        category,
        shortDescription,
        fullDescription,
        imageUrl,
        isStockImage,
        isActive,
        isFeatured,
        sortOrder,
      })
      .returning();

    res.status(201).json({ service: created });
  } catch (error) {
    console.error('Create service failed:', error);
    res.status(500).json({ error: 'Unable to add service.' });
  }
});

app.patch('/api/admin/services/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid service ID.' });
      return;
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (typeof req.body?.name === 'string' && req.body.name.trim()) updates.name = sanitizeText(req.body.name, 100);
    if (typeof req.body?.category === 'string' && req.body.category.trim()) updates.category = sanitizeText(req.body.category, 60);
    if (typeof req.body?.shortDescription === 'string') updates.shortDescription = sanitizeText(req.body.shortDescription, 300);
    if (typeof req.body?.fullDescription === 'string') updates.fullDescription = sanitizeText(req.body.fullDescription, 1500);
    if (req.body?.imageUrl !== undefined) {
      const img = sanitizeText(req.body.imageUrl, 2_000_000) || null;
      if (!isSafeImageUrl(img)) {
        res.status(400).json({ error: 'Invalid image URL format.' });
        return;
      }
      updates.imageUrl = img;
    }
    if (typeof req.body?.isStockImage === 'boolean') updates.isStockImage = req.body.isStockImage;
    if (typeof req.body?.isActive === 'boolean') updates.isActive = req.body.isActive;
    if (typeof req.body?.isFeatured === 'boolean') updates.isFeatured = req.body.isFeatured;
    if (req.body?.sortOrder !== undefined) updates.sortOrder = Number(req.body.sortOrder) || 0;

    const [updated] = await db.update(services).set(updates).where(eq(services.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    res.json({ service: updated });
  } catch (error) {
    console.error('Update service failed:', error);
    res.status(500).json({ error: 'Unable to update service.' });
  }
});

app.delete('/api/admin/services/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid service ID.' });
      return;
    }
    await db.delete(services).where(eq(services.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete service failed:', error);
    res.status(500).json({ error: 'Unable to delete service.' });
  }
});

// Pricing management
app.get('/api/admin/pricing', requireFirebaseAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const rows = await db.select().from(servicePricing).orderBy(asc(servicePricing.sortOrder), asc(servicePricing.id));
    res.json({ pricing: rows });
  } catch (error) {
    console.error('Admin pricing fetch failed:', error);
    res.status(500).json({ error: 'Unable to load pricing.' });
  }
});

app.post('/api/admin/pricing', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const serviceName = sanitizeText(req.body?.serviceName, 100);
    const shortDescription = sanitizeText(req.body?.shortDescription, 300);
    const vehicleCategory = sanitizeText(req.body?.vehicleCategory, 60) || 'All Vehicles';
    const isQuotationBased = req.body?.isQuotationBased !== false;
    const rawPrice = sanitizeText(req.body?.priceLabel, 60);
    const priceLabel = isQuotationBased || !rawPrice ? 'CONTACT FOR PRICE' : rawPrice;
    const serviceId = req.body?.serviceId ? Number(req.body.serviceId) : null;
    const isActive = req.body?.isActive !== false;
    const sortOrder = Number(req.body?.sortOrder) || 0;

    if (serviceName.length < 2 || shortDescription.length < 4) {
      res.status(400).json({ error: 'Service name and description are required.' });
      return;
    }

    const [created] = await db
      .insert(servicePricing)
      .values({
        serviceId: serviceId && serviceId > 0 ? serviceId : null,
        serviceName,
        shortDescription,
        vehicleCategory,
        priceLabel,
        isQuotationBased,
        isActive,
        sortOrder,
      })
      .returning();

    res.status(201).json({ pricing: created });
  } catch (error) {
    console.error('Create pricing failed:', error);
    res.status(500).json({ error: 'Unable to add pricing entry.' });
  }
});

app.patch('/api/admin/pricing/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid pricing ID.' });
      return;
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (typeof req.body?.serviceName === 'string') updates.serviceName = sanitizeText(req.body.serviceName, 100);
    if (typeof req.body?.shortDescription === 'string') updates.shortDescription = sanitizeText(req.body.shortDescription, 300);
    if (typeof req.body?.vehicleCategory === 'string') updates.vehicleCategory = sanitizeText(req.body.vehicleCategory, 60);
    if (typeof req.body?.isQuotationBased === 'boolean') updates.isQuotationBased = req.body.isQuotationBased;
    if (typeof req.body?.priceLabel === 'string') {
      const p = sanitizeText(req.body.priceLabel, 60);
      updates.priceLabel = req.body?.isQuotationBased === true || !p ? 'CONTACT FOR PRICE' : p;
    } else if (req.body?.isQuotationBased === true) {
      updates.priceLabel = 'CONTACT FOR PRICE';
    }
    if (typeof req.body?.isActive === 'boolean') updates.isActive = req.body.isActive;
    if (req.body?.sortOrder !== undefined) updates.sortOrder = Number(req.body.sortOrder) || 0;

    const [updated] = await db.update(servicePricing).set(updates).where(eq(servicePricing.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: 'Pricing entry not found.' });
      return;
    }
    res.json({ pricing: updated });
  } catch (error) {
    console.error('Update pricing failed:', error);
    res.status(500).json({ error: 'Unable to update pricing entry.' });
  }
});

app.delete('/api/admin/pricing/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid pricing ID.' });
      return;
    }
    await db.delete(servicePricing).where(eq(servicePricing.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete pricing failed:', error);
    res.status(500).json({ error: 'Unable to delete pricing entry.' });
  }
});

// Gallery management
app.get('/api/admin/gallery', requireFirebaseAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const rows = await db.select().from(galleryItems).orderBy(asc(galleryItems.sortOrder), asc(galleryItems.id));
    res.json({ gallery: rows });
  } catch (error) {
    console.error('Admin gallery fetch failed:', error);
    res.status(500).json({ error: 'Unable to load gallery items.' });
  }
});

app.post('/api/admin/gallery', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const title = sanitizeText(req.body?.title, 120);
    const category = sanitizeText(req.body?.category, 60);
    const imageUrl = sanitizeText(req.body?.imageUrl, 2_000_000);
    const beforeImageUrl = sanitizeText(req.body?.beforeImageUrl, 2_000_000) || null;
    const altText = sanitizeText(req.body?.altText, 240) || title;
    const caption = sanitizeText(req.body?.caption, 300) || null;
    const isAuthenticWork = Boolean(req.body?.isAuthenticWork);
    const sortOrder = Number(req.body?.sortOrder) || 0;
    const isVisible = req.body?.isVisible !== false;

    if (!title || !category || !imageUrl) {
      res.status(400).json({ error: 'Title, category, and photograph are required.' });
      return;
    }
    if (!isSafeImageUrl(imageUrl) || !isSafeImageUrl(beforeImageUrl)) {
      res.status(400).json({ error: 'Invalid image format. Use HTTPS URL or uploaded JPEG/PNG/WebP image.' });
      return;
    }
    if (category === 'Before-and-After Comparisons' && (!isAuthenticWork || !beforeImageUrl)) {
      res.status(400).json({
        error: 'Before-and-after comparisons require genuine before & after photographs of the same vehicle.',
      });
      return;
    }

    const [created] = await db
      .insert(galleryItems)
      .values({
        title,
        category,
        imageUrl,
        beforeImageUrl,
        altText,
        caption,
        isAuthenticWork,
        sortOrder,
        isVisible,
      })
      .returning();

    res.status(201).json({ item: created });
  } catch (error) {
    console.error('Create gallery item failed:', error);
    res.status(500).json({ error: 'Unable to add gallery photograph.' });
  }
});

app.patch('/api/admin/gallery/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid gallery ID.' });
      return;
    }
    const updates: Record<string, unknown> = {};
    if (typeof req.body?.title === 'string') updates.title = sanitizeText(req.body.title, 120);
    if (typeof req.body?.category === 'string') updates.category = sanitizeText(req.body.category, 60);
    if (typeof req.body?.altText === 'string') updates.altText = sanitizeText(req.body.altText, 240);
    if (req.body?.caption !== undefined) updates.caption = sanitizeText(req.body.caption, 300) || null;
    if (typeof req.body?.isVisible === 'boolean') updates.isVisible = req.body.isVisible;
    if (typeof req.body?.isAuthenticWork === 'boolean') updates.isAuthenticWork = req.body.isAuthenticWork;
    if (req.body?.sortOrder !== undefined) updates.sortOrder = Number(req.body.sortOrder) || 0;

    const [updated] = await db.update(galleryItems).set(updates).where(eq(galleryItems.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: 'Gallery item not found.' });
      return;
    }
    res.json({ item: updated });
  } catch (error) {
    console.error('Update gallery item failed:', error);
    res.status(500).json({ error: 'Unable to update gallery item.' });
  }
});

app.delete('/api/admin/gallery/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid gallery ID.' });
      return;
    }
    await db.delete(galleryItems).where(eq(galleryItems.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete gallery item failed:', error);
    res.status(500).json({ error: 'Unable to remove gallery photograph.' });
  }
});

// Testimonials management (strictly owner-supplied genuine reviews)
app.get('/api/admin/testimonials', requireFirebaseAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const rows = await db.select().from(testimonials).orderBy(desc(testimonials.createdAt));
    res.json({ testimonials: rows });
  } catch (error) {
    console.error('Admin testimonials fetch failed:', error);
    res.status(500).json({ error: 'Unable to load testimonials.' });
  }
});

app.post('/api/admin/testimonials', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const customerName = sanitizeText(req.body?.customerName, 80);
    const vehicleInfo = sanitizeText(req.body?.vehicleInfo, 80) || null;
    const rating = Math.min(5, Math.max(1, Number(req.body?.rating) || 5));
    const quote = sanitizeText(req.body?.quote, 600);
    const source = sanitizeText(req.body?.source, 60) || 'Verified Customer';
    const isPublished = req.body?.isPublished !== false;

    if (customerName.length < 2 || quote.length < 5) {
      res.status(400).json({ error: 'Customer name and genuine feedback quote are required.' });
      return;
    }

    const [created] = await db
      .insert(testimonials)
      .values({ customerName, vehicleInfo, rating, quote, source, isPublished })
      .returning();

    res.status(201).json({ testimonial: created });
  } catch (error) {
    console.error('Create testimonial failed:', error);
    res.status(500).json({ error: 'Unable to add testimonial.' });
  }
});

app.patch('/api/admin/testimonials/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid testimonial ID.' });
      return;
    }
    const updates: Record<string, unknown> = {};
    if (typeof req.body?.isPublished === 'boolean') updates.isPublished = req.body.isPublished;
    if (typeof req.body?.customerName === 'string') updates.customerName = sanitizeText(req.body.customerName, 80);
    if (typeof req.body?.quote === 'string') updates.quote = sanitizeText(req.body.quote, 600);

    const [updated] = await db.update(testimonials).set(updates).where(eq(testimonials.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: 'Testimonial not found.' });
      return;
    }
    res.json({ testimonial: updated });
  } catch (error) {
    console.error('Update testimonial failed:', error);
    res.status(500).json({ error: 'Unable to update testimonial.' });
  }
});

app.delete('/api/admin/testimonials/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid testimonial ID.' });
      return;
    }
    await db.delete(testimonials).where(eq(testimonials.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete testimonial failed:', error);
    res.status(500).json({ error: 'Unable to delete testimonial.' });
  }
});

// Appointment Schedule, Capacity, Holidays & Blocked Slots
app.get('/api/admin/schedule', requireFirebaseAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const [capRows, slotsRows, holidaysRows, blockedRows] = await Promise.all([
      db.select().from(appointmentCapacity).limit(1),
      db.select().from(appointmentSlots).orderBy(asc(appointmentSlots.sortOrder), asc(appointmentSlots.id)),
      db.select().from(businessHolidays).orderBy(asc(businessHolidays.holidayDate)),
      db.select().from(blockedSlots).orderBy(asc(blockedSlots.blockDate)),
    ]);

    res.json({
      capacity: capRows[0] ?? null,
      slots: slotsRows,
      holidays: holidaysRows,
      blockedSlots: blockedRows,
    });
  } catch (error) {
    console.error('Admin schedule fetch failed:', error);
    res.status(500).json({ error: 'Unable to load schedule settings.' });
  }
});

app.put('/api/admin/capacity', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const dailyMaxCapacity = Math.max(0, Math.min(200, Number(req.body?.dailyMaxCapacity) || 0));
    const defaultSlotCapacity = Math.max(0, Math.min(50, Number(req.body?.defaultSlotCapacity) || 0));

    const [existing] = await db.select().from(appointmentCapacity).limit(1);
    if (existing) {
      const [updated] = await db
        .update(appointmentCapacity)
        .set({
          dailyMaxCapacity,
          defaultSlotCapacity,
          fridayClosed: true, // Always enforced closed on Friday
          updatedAt: new Date(),
        })
        .where(eq(appointmentCapacity.id, existing.id))
        .returning();
      res.json({ capacity: updated });
      return;
    }

    const [created] = await db
      .insert(appointmentCapacity)
      .values({ dailyMaxCapacity, defaultSlotCapacity, fridayClosed: true })
      .returning();
    res.json({ capacity: created });
  } catch (error) {
    console.error('Update capacity failed:', error);
    res.status(500).json({ error: 'Unable to update capacity settings.' });
  }
});

app.post('/api/admin/slots', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const slotLabel = sanitizeText(req.body?.slotLabel, 60);
    const startTime = sanitizeText(req.body?.startTime, 5);
    const endTime = sanitizeText(req.body?.endTime, 5);
    const maxCapacity = Math.max(0, Math.min(50, Number(req.body?.maxCapacity) || 1));

    if (!slotLabel || !/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
      res.status(400).json({ error: 'Valid slot label, start time (HH:MM), and end time (HH:MM) are required.' });
      return;
    }

    if (startTime < '08:00' || endTime > '21:30' || startTime >= endTime) {
      res.status(400).json({ error: 'Slots must fall within business hours (08:00 to 21:30).' });
      return;
    }

    const [created] = await db
      .insert(appointmentSlots)
      .values({
        slotLabel,
        startTime,
        endTime,
        maxCapacity,
        isActive: true,
        sortOrder: Number(req.body?.sortOrder) || 10,
      })
      .returning();
    res.status(201).json({ slot: created });
  } catch (error) {
    console.error('Create slot failed:', error);
    res.status(500).json({ error: 'Unable to add appointment slot.' });
  }
});

app.patch('/api/admin/slots/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid slot ID.' });
      return;
    }
    const updates: Record<string, unknown> = {};
    if (req.body?.maxCapacity !== undefined) {
      updates.maxCapacity = Math.max(0, Math.min(50, Number(req.body.maxCapacity) || 0));
    }
    if (typeof req.body?.isActive === 'boolean') updates.isActive = req.body.isActive;
    if (typeof req.body?.slotLabel === 'string') updates.slotLabel = sanitizeText(req.body.slotLabel, 60);

    const [updated] = await db.update(appointmentSlots).set(updates).where(eq(appointmentSlots.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: 'Slot not found.' });
      return;
    }
    res.json({ slot: updated });
  } catch (error) {
    console.error('Update slot failed:', error);
    res.status(500).json({ error: 'Unable to update appointment slot.' });
  }
});

app.post('/api/admin/holidays', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const holidayDate = sanitizeText(req.body?.holidayDate, 10);
    const reason = sanitizeText(req.body?.reason, 160);
    if (!isValidYmd(holidayDate) || !reason) {
      res.status(400).json({ error: 'Valid holiday date (YYYY-MM-DD) and reason are required.' });
      return;
    }
    const [created] = await db
      .insert(businessHolidays)
      .values({ holidayDate, reason })
      .onConflictDoUpdate({
        target: businessHolidays.holidayDate,
        set: { reason },
      })
      .returning();
    res.status(201).json({ holiday: created });
  } catch (error) {
    console.error('Create holiday failed:', error);
    res.status(500).json({ error: 'Unable to add business holiday.' });
  }
});

app.delete('/api/admin/holidays/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid holiday ID.' });
      return;
    }
    await db.delete(businessHolidays).where(eq(businessHolidays.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete holiday failed:', error);
    res.status(500).json({ error: 'Unable to delete holiday.' });
  }
});

app.post('/api/admin/blocked-slots', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const blockDate = sanitizeText(req.body?.blockDate, 10);
    const slotId = Number(req.body?.slotId);
    const reason = sanitizeText(req.body?.reason, 160) || 'Blocked by workshop';

    if (!isValidYmd(blockDate) || !Number.isInteger(slotId) || slotId <= 0) {
      res.status(400).json({ error: 'Valid date and slot are required.' });
      return;
    }

    const [created] = await db.insert(blockedSlots).values({ blockDate, slotId, reason }).returning();
    res.status(201).json({ blockedSlot: created });
  } catch (error) {
    console.error('Block slot failed:', error);
    res.status(500).json({ error: 'Unable to block slot.' });
  }
});

app.delete('/api/admin/blocked-slots/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid blocked slot ID.' });
      return;
    }
    await db.delete(blockedSlots).where(eq(blockedSlots.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Unblock slot failed:', error);
    res.status(500).json({ error: 'Unable to unblock slot.' });
  }
});

// Business settings (e.g. Google Review URL)
app.get('/api/admin/settings', requireFirebaseAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const rows = await db.select().from(businessSettings);
    const settings: Record<string, string> = {};
    for (const r of rows) settings[r.settingKey] = r.settingValue;
    res.json({ settings });
  } catch (error) {
    console.error('Fetch settings failed:', error);
    res.status(500).json({ error: 'Unable to load settings.' });
  }
});

app.put('/api/admin/settings', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const googleReviewUrl = sanitizeText(req.body?.google_review_url, 500);
    if (!isSafeExternalUrl(googleReviewUrl)) {
      res.status(400).json({ error: 'Google Review URL must be a valid https:// link or empty.' });
      return;
    }

    await db
      .insert(businessSettings)
      .values({ settingKey: 'google_review_url', settingValue: googleReviewUrl, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: businessSettings.settingKey,
        set: { settingValue: googleReviewUrl, updatedAt: new Date() },
      });

    res.json({ ok: true });
  } catch (error) {
    console.error('Update settings failed:', error);
    res.status(500).json({ error: 'Unable to save settings.' });
  }
});

// Admin Team RBAC management (Owner only)
app.get('/api/admin/team', requireFirebaseAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const rows = await db.select().from(adminUsers).orderBy(asc(adminUsers.id));
    res.json({ team: rows });
  } catch (error) {
    console.error('Fetch team failed:', error);
    res.status(500).json({ error: 'Unable to load team members.' });
  }
});

app.post('/api/admin/team', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    if (req.admin?.role !== 'owner') {
      res.status(403).json({ error: 'Only the workshop owner can add administrator accounts.' });
      return;
    }
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    const displayName = sanitizeText(req.body?.displayName, 80) || null;
    const role = req.body?.role === 'manager' || req.body?.role === 'staff' ? req.body.role : 'manager';

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid Google account email address.' });
      return;
    }

    const [created] = await db
      .insert(adminUsers)
      .values({
        uid: `pending:${email}`,
        email,
        displayName,
        role,
        isActive: true,
      })
      .returning();

    res.status(201).json({ member: created });
  } catch (error) {
    console.error('Add team member failed:', error);
    res.status(500).json({ error: 'Unable to add team member. Email may already exist.' });
  }
});

app.delete('/api/admin/team/:id', requireFirebaseAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    if (req.admin?.role !== 'owner') {
      res.status(403).json({ error: 'Only the workshop owner can remove administrator accounts.' });
      return;
    }
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0 || id === req.admin.id) {
      res.status(400).json({ error: 'Cannot remove your own active owner account.' });
      return;
    }
    await db.delete(adminUsers).where(eq(adminUsers.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Remove team member failed:', error);
    res.status(500).json({ error: 'Unable to remove team member.' });
  }
});

// Vite dev middleware or production static assets
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`XYZ Automobile Service Centre server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
