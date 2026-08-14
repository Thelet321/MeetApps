import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { hashPassword } from "../lib/auth/password";
import { zonedTimeToUtc } from "../lib/time";

const adapter = new PrismaLibSql({
  url: process.env.DATABASE_URL ?? "file:./dev.db",
  authToken: process.env.TURSO_AUTH_TOKEN,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL ?? "admin@example.com").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_DEFAULT_PASSWORD ?? "change-me-now";

  const admin = await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash: await hashPassword(adminPassword),
    },
  });
  console.log(`Admin user ready: ${admin.email} (change the password after first login)`);

  // Prices are placeholders — the owner will set the real ones from /admin/services.
  const ceramicsServices = await Promise.all([
    prisma.service.upsert({
      where: { id: "seed-ceramics-3h" },
      update: {},
      create: {
        id: "seed-ceramics-3h",
        category: "CERAMICS",
        name: "סדנת קרמיקה שלוש שעות",
        priceAgorot: 18000,
        durationMinutes: 180,
      },
    }),
    prisma.service.upsert({
      where: { id: "seed-ceramics-2h" },
      update: {},
      create: {
        id: "seed-ceramics-2h",
        category: "CERAMICS",
        name: "סדנת קרמיקה שעתיים",
        priceAgorot: 13000,
        durationMinutes: 120,
      },
    }),
  ]);

  const gelServices = await Promise.all([
    prisma.service.upsert({
      where: { id: "seed-gel-removal" },
      update: {},
      create: {
        id: "seed-gel-removal",
        category: "GEL_POLISH",
        name: "הסרת לק",
        priceAgorot: 4000,
        durationMinutes: 30,
      },
    }),
    prisma.service.upsert({
      where: { id: "seed-gel-manicure" },
      update: {},
      create: {
        id: "seed-gel-manicure",
        category: "GEL_POLISH",
        name: "מניקור בלבד",
        priceAgorot: 8000,
        durationMinutes: 45,
      },
    }),
    prisma.service.upsert({
      where: { id: "seed-gel-build" },
      update: {},
      create: {
        id: "seed-gel-build",
        category: "GEL_POLISH",
        name: "בניית ג'ל",
        priceAgorot: 15000,
        durationMinutes: 90,
      },
    }),
    prisma.service.upsert({
      where: { id: "seed-gel-anatomic" },
      update: {},
      create: {
        id: "seed-gel-anatomic",
        category: "GEL_POLISH",
        name: "מניקור אנטומי",
        priceAgorot: 11000,
        durationMinutes: 60,
      },
    }),
  ]);

  // Open slots spread across the next few weeks (so the weekly calendar has
  // something to show when navigating forward), each tied to one service.
  const today = new Date();
  const slotPlans: { service: (typeof ceramicsServices)[number]; daysFromNow: number; hour: number }[] = [
    { service: ceramicsServices[0], daysFromNow: 2, hour: 18 },
    { service: ceramicsServices[1], daysFromNow: 4, hour: 19 },
    { service: ceramicsServices[0], daysFromNow: 9, hour: 18 },
    { service: ceramicsServices[1], daysFromNow: 16, hour: 18 },
    { service: ceramicsServices[0], daysFromNow: 23, hour: 18 },
    { service: gelServices[1], daysFromNow: 3, hour: 17 },
    { service: gelServices[2], daysFromNow: 5, hour: 20 },
    { service: gelServices[0], daysFromNow: 5, hour: 22 },
    { service: gelServices[3], daysFromNow: 10, hour: 17 },
    { service: gelServices[1], daysFromNow: 17, hour: 17 },
    { service: gelServices[2], daysFromNow: 24, hour: 20 },
  ];

  for (const plan of slotPlans) {
    const target = new Date(today);
    target.setDate(target.getDate() + plan.daysFromNow);
    const startAt = zonedTimeToUtc(
      target.getFullYear(),
      target.getMonth() + 1,
      target.getDate(),
      plan.hour,
      0,
    );
    const endAt = new Date(startAt.getTime() + plan.service.durationMinutes * 60_000);

    const existing = await prisma.timeSlot.findFirst({
      where: { serviceId: plan.service.id, startAt },
    });
    if (!existing) {
      await prisma.timeSlot.create({
        data: { category: plan.service.category, serviceId: plan.service.id, startAt, endAt, capacity: 4 },
      });
    }
  }

  await prisma.coupon.upsert({
    where: { code: "WELCOME10" },
    update: {},
    create: {
      code: "WELCOME10",
      discountType: "PERCENT",
      discountValue: 10,
      active: true,
    },
  });

  await prisma.punchCardType.upsert({
    where: { id: "seed-punch-ceramics-5" },
    update: {},
    create: {
      id: "seed-punch-ceramics-5",
      category: "CERAMICS",
      name: "כרטיסיית 5 מפגשי קרמיקה",
      sessionCount: 5,
      priceAgorot: 50000,
    },
  });

  await prisma.punchCardType.upsert({
    where: { id: "seed-punch-gel-5" },
    update: {},
    create: {
      id: "seed-punch-gel-5",
      category: "GEL_POLISH",
      name: "כרטיסיית 5 מפגשי לק ג'ל",
      sessionCount: 5,
      priceAgorot: 65000,
    },
  });

  console.log(
    `Seeded ${ceramicsServices.length} ceramics services, ${gelServices.length} gel-polish services, ${slotPlans.length} time slots, 1 coupon, 2 punch-card types.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
