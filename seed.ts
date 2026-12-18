import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  appointmentCapacity,
  appointmentSlots,
  businessSettings,
  galleryItems,
  servicePricing,
  services,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const existingServices = await db.select({ total: count() }).from(services);
  if ((existingServices[0]?.total ?? 0) > 0) {
    return;
  }

  await db.transaction(async (tx) => {
    const doubleCheck = await tx.select({ total: count() }).from(services);
    if ((doubleCheck[0]?.total ?? 0) > 0) {
      return;
    }

    const insertedServices = await tx
      .insert(services)
      .values([
        {
          slug: 'exterior-car-wash',
          name: 'Exterior Car Wash',
          category: 'Exterior Care',
          shortDescription:
            'pH-neutral snow foam pre-wash, gentle two-bucket hand wash, wheel arch degreasing, and spot-free microfiber drying.',
          fullDescription:
            'A disciplined exterior cleansing protocol engineered to lift Chikkamagaluru hill dust and road film without inducing wash swirls. Includes pH-balanced foam dwell, deep alloy wheel barrel cleaning, glass decontamination, and plush microfiber drying.',
          imageUrl: '/src/assets/images/service_exterior_wash_1797268116332.jpg',
          isStockImage: true,
          isActive: true,
          isFeatured: true,
          sortOrder: 1,
        },
        {
          slug: 'interior-cleaning',
          name: 'Interior Cleaning',
          category: 'Interior Care',
          shortDescription:
            'Precision cabin vacuuming, dashboard and console detailing, air-vent brushing, and interior glass clarity treatment.',
          fullDescription:
            'Restores an immaculate, dust-free cabin environment. Every switch, trim seam, floor mat, and seat bolster is carefully vacuumed and wiped using residue-free interior cleansers safe for leather, alcantara, and satin plastics.',
          imageUrl: '/src/assets/images/service_interior_clean_1797268116425.jpg',
          isStockImage: true,
          isActive: true,
          isFeatured: true,
          sortOrder: 2,
        },
        {
          slug: 'car-polishing',
          name: 'Car Polishing',
          category: 'Detailing & Protection',
          shortDescription:
            'Machine paint correction and multi-stage polishing to reduce swirl marks, oxidation, and light surface haze.',
          fullDescription:
            'Dedicated dual-action machine polishing tailored to your vehicle clearcoat thickness. Eliminates fine wash marring, restores optical depth, and leaves a deep, mirror-sharp metallic finish.',
          imageUrl: '/src/assets/images/service_paint_polish_1797268116330.jpg',
          isStockImage: true,
          isActive: true,
          isFeatured: true,
          sortOrder: 3,
        },
        {
          slug: 'engine-cleaning',
          name: 'Engine Cleaning',
          category: 'Mechanical & Bay',
          shortDescription:
            'Safe low-moisture engine bay degreasing, sensor-safe air drying, and matte OEM trim dressing.',
          fullDescription:
            'Careful compartmentalised engine bay cleaning with sensitive electronics masked prior to treatment. Removes oil mist and dust accumulation followed by non-greasy OEM-look polymer dressing.',
          imageUrl: '/src/assets/images/service_engine_care_1797268116693.jpg',
          isStockImage: true,
          isActive: true,
          isFeatured: true,
          sortOrder: 4,
        },
        {
          slug: 'complete-car-detailing',
          name: 'Complete Car Detailing',
          category: 'Detailing & Protection',
          shortDescription:
            'Full bumper-to-bumper interior and exterior restoration combining deep decontamination, paint gloss refinement, and cabin conditioning.',
          fullDescription:
            'Our comprehensive studio package uniting exterior snow-foam wash, iron and tar decontamination, single-stage gloss enhancement, thorough interior deep cleansing, and trim protection.',
          imageUrl: null,
          isStockImage: false,
          isActive: true,
          isFeatured: true,
          sortOrder: 5,
        },
        {
          slug: 'interior-deep-cleaning',
          name: 'Interior Deep Cleaning',
          category: 'Interior Care',
          shortDescription:
            'Intensive upholstery extraction, leather conditioning, headliner care, and odour neutralisation.',
          fullDescription:
            'Designed for cabins requiring restorative attention. Targets embedded stains across fabric seats, carpets, and door cards while nourishing leather upholstery to prevent cracking.',
          imageUrl: null,
          isStockImage: false,
          isActive: true,
          isFeatured: false,
          sortOrder: 6,
        },
        {
          slug: 'paint-protection',
          name: 'Paint Protection',
          category: 'Detailing & Protection',
          shortDescription:
            'Hydrophobic sealant and ceramic-grade surface protection shielding paintwork against UV rays, rain spotting, and road grime.',
          fullDescription:
            'Long-lasting protective barrier engineered for Western Ghats monsoon conditions and intense sunlight. Enhances water beading, simplifies routine washing, and preserves clearcoat brilliance.',
          imageUrl: null,
          isStockImage: false,
          isActive: true,
          isFeatured: false,
          sortOrder: 7,
        },
        {
          slug: 'bike-washing',
          name: 'Bike Washing',
          category: 'Two-Wheeler',
          shortDescription:
            'Dedicated foam wash, chain-area degreasing, and detailed drying for motorcycles and scooters (subject to workshop availability).',
          fullDescription:
            'Gentle two-wheeler cleansing with low-pressure rinsing around bearings and switchgear, finished with dry-air blowdown and paint-safe wax protection.',
          imageUrl: null,
          isStockImage: false,
          isActive: false,
          isFeatured: false,
          sortOrder: 8,
        },
      ])
      .returning();

    await tx.insert(servicePricing).values(
      insertedServices.map((svc, idx) => ({
        serviceId: svc.id,
        serviceName: svc.name,
        shortDescription: svc.shortDescription,
        vehicleCategory: svc.category === 'Two-Wheeler' ? 'Two-Wheeler' : 'Hatchback / Sedan / SUV',
        priceLabel: 'CONTACT FOR PRICE',
        isQuotationBased: true,
        isActive: svc.isActive,
        sortOrder: idx + 1,
      })),
    );

    await tx.insert(appointmentCapacity).values({
      dailyMaxCapacity: 14,
      defaultSlotCapacity: 2,
      fridayClosed: true,
    });

    await tx.insert(appointmentSlots).values([
      { slotLabel: '08:00 AM – 09:30 AM', startTime: '08:00', endTime: '09:30', maxCapacity: 2, isActive: true, sortOrder: 1 },
      { slotLabel: '09:30 AM – 11:00 AM', startTime: '09:30', endTime: '11:00', maxCapacity: 2, isActive: true, sortOrder: 2 },
      { slotLabel: '11:00 AM – 12:30 PM', startTime: '11:00', endTime: '12:30', maxCapacity: 2, isActive: true, sortOrder: 3 },
      { slotLabel: '12:30 PM – 02:00 PM', startTime: '12:30', endTime: '14:00', maxCapacity: 2, isActive: true, sortOrder: 4 },
      { slotLabel: '02:00 PM – 03:30 PM', startTime: '14:00', endTime: '15:30', maxCapacity: 2, isActive: true, sortOrder: 5 },
      { slotLabel: '03:30 PM – 05:00 PM', startTime: '15:30', endTime: '17:00', maxCapacity: 2, isActive: true, sortOrder: 6 },
      { slotLabel: '05:00 PM – 06:30 PM', startTime: '17:00', endTime: '18:30', maxCapacity: 2, isActive: true, sortOrder: 7 },
      { slotLabel: '06:30 PM – 08:00 PM', startTime: '18:30', endTime: '20:00', maxCapacity: 2, isActive: true, sortOrder: 8 },
      { slotLabel: '08:00 PM – 09:30 PM', startTime: '20:00', endTime: '21:30', maxCapacity: 2, isActive: true, sortOrder: 9 },
    ]);

    await tx.insert(galleryItems).values([
      {
        title: 'Studio Lighting & Mirror Paintwork Finish',
        category: 'Exterior Detailing',
        imageUrl: '/src/assets/images/hero_luxury_studio_1797268115644.jpg',
        altText: 'Black luxury sedan inside a dark detailing bay under warm champagne-gold overhead lighting',
        caption: 'High-gloss clearcoat presentation inside a dedicated detailing bay.',
        isAuthenticWork: false,
        sortOrder: 1,
        isVisible: true,
      },
      {
        title: 'Hand-Finished Microfiber Inspection',
        category: 'Workshop Photography',
        imageUrl: '/src/assets/images/intro_detailing_bay_1797268115755.jpg',
        altText: 'Detailer wearing black gloves inspecting and buffing dark metallic car hood under studio lights',
        caption: 'Precision hand-finishing and inspection under directional lighting.',
        isAuthenticWork: false,
        sortOrder: 2,
        isVisible: true,
      },
      {
        title: 'pH-Neutral Snow Foam Treatment',
        category: 'Car Washing',
        imageUrl: '/src/assets/images/service_exterior_wash_1797268116332.jpg',
        altText: 'Dark SUV covered in thick snow foam wash inside a modern wash bay',
        caption: 'Thick snow-foam pre-wash dwell to safely lift road grime.',
        isAuthenticWork: false,
        sortOrder: 3,
        isVisible: true,
      },
      {
        title: 'Perforated Leather & Cabin Conditioning',
        category: 'Interior Cleaning',
        imageUrl: '/src/assets/images/service_interior_clean_1797268116425.jpg',
        altText: 'Clean black leather car interior with conditioned dashboard and subtle warm ambient lighting',
        caption: 'Conditioned leather seating and dust-free cabin trim surfaces.',
        isAuthenticWork: false,
        sortOrder: 4,
        isVisible: true,
      },
      {
        title: 'Dual-Action Clearcoat Correction',
        category: 'Car Polishing',
        imageUrl: '/src/assets/images/service_paint_polish_1797268116330.jpg',
        altText: 'Dual-action machine polisher refining mirror-black automotive paintwork',
        caption: 'Multi-stage dual-action polishing for deep optical paint clarity.',
        isAuthenticWork: false,
        sortOrder: 5,
        isVisible: true,
      },
      {
        title: 'Compartmentalised Engine Bay Care',
        category: 'Workshop Photography',
        imageUrl: '/src/assets/images/service_engine_care_1797268116693.jpg',
        altText: 'Clean automobile engine bay with matte carbon and metallic intake components',
        caption: 'Low-moisture engine bay degreasing and matte OEM trim dressing.',
        isAuthenticWork: false,
        sortOrder: 6,
        isVisible: true,
      },
    ]);

    await tx
      .insert(businessSettings)
      .values([
        { settingKey: 'google_review_url', settingValue: '' },
        { settingKey: 'announcement_banner', settingValue: '' },
      ])
      .onConflictDoNothing();
  });
}
