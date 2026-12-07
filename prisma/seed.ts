import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

async function main() {
  console.log("Seeding Fenan Dental Clinic database...");

  // 1. Clinic Settings
  await prisma.clinicSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      clinicName: "Fenan Dental Clinic",
      phone: "+251 912 819 999",
      email: "support@fenandentalclinic.com",
      address: "Goro Adebabay / Goro Square (Mesgid), Addis Ababa, Ethiopia",
      workingHours: "Mon – Sat: 8:30 AM – 6:00 PM (To be confirmed by clinic)",
      defaultSlotMinutes: 30,
      paymentMethods: "Cash, Telebirr, CBE Birr, Bank Transfer, POS Card",
    },
  });

  // 2. Staff Users (Individual generated initial passwords; mustChangePassword=true)
  const usersData = [
    {
      email: "dr.natinael@fenandentalclinic.com",
      fullName: "Dr. Natinael Emito",
      phone: "+251 912 819 999",
      role: "SUPER_ADMIN",
      specialty: "Clinic Founder & Dental Surgeon",
      bio: "Founder of Fenan Dental Clinic in Goro Adebabay, Addis Ababa, committed to patient-centered dental care.",
    },
    {
      email: "manager@fenandentalclinic.com",
      fullName: "Selamawit Tadesse",
      phone: "+251 911 000 101",
      role: "CLINIC_MANAGER",
      specialty: "Clinic Operations Manager",
    },
    {
      email: "dentist2@fenandentalclinic.com",
      fullName: "Dr. Dawit Bekele",
      phone: "+251 911 000 102",
      role: "DENTIST",
      specialty: "Orthodontics & Restorative Care",
    },
    {
      email: "reception@fenandentalclinic.com",
      fullName: "Tigist Alemu",
      phone: "+251 911 000 103",
      role: "RECEPTIONIST",
      specialty: "Front Desk Coordinator",
    },
    {
      email: "assistant@fenandentalclinic.com",
      fullName: "Meron Girma",
      phone: "+251 911 000 104",
      role: "DENTAL_ASSISTANT",
      specialty: "Chairside Dental Assistant",
    },
    {
      email: "accountant@fenandentalclinic.com",
      fullName: "Yohannes Kebede",
      phone: "+251 911 000 105",
      role: "ACCOUNTANT",
      specialty: "Finance & Billing Officer",
    },
    {
      email: "inventory@fenandentalclinic.com",
      fullName: "Birtukan Tesfaye",
      phone: "+251 911 000 106",
      role: "INVENTORY_MANAGER",
      specialty: "Materials & Sterilization Supply",
    },
  ];

  for (const u of usersData) {
    const initialPw =
      process.env.SEED_INITIAL_PASSWORD ||
      `${crypto.randomBytes(9).toString("base64url")}A1!`;
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        ...u,
        passwordHash: hashPassword(initialPw),
        mustChangePassword: true,
      },
    });
  }

  const drNatinael = await prisma.user.findUniqueOrThrow({
    where: { email: "dr.natinael@fenandentalclinic.com" },
  });
  const drDawit = await prisma.user.findUniqueOrThrow({
    where: { email: "dentist2@fenandentalclinic.com" },
  });
  const receptionist = await prisma.user.findUniqueOrThrow({
    where: { email: "reception@fenandentalclinic.com" },
  });

  // 3. Treatment Chairs
  const chairs = [
    { name: "Chair 1 — Main Suite", room: "Suite A" },
    { name: "Chair 2 — Orthodontics", room: "Suite B" },
    { name: "Chair 3 — Hygiene & Diagnostics", room: "Suite C" },
  ];
  for (const c of chairs) {
    await prisma.chair.upsert({
      where: { name: c.name },
      update: {},
      create: c,
    });
  }
  const chair1 = await prisma.chair.findFirstOrThrow({ where: { name: "Chair 1 — Main Suite" } });
  const chair2 = await prisma.chair.findFirstOrThrow({ where: { name: "Chair 2 — Orthodontics" } });

  // 4. Service Catalogue (Configurable ETB defaults)
  const services = [
    {
      slug: "dental-implants",
      nameEn: "Dental Implants",
      nameAm: "የጥርስ ተከላ",
      nameOm: "Ilkaan Bakka Buusuu",
      category: "Implantology",
      defaultPriceEtb: 45000,
      defaultDurationMin: 60,
    },
    {
      slug: "braces-orthodontics",
      nameEn: "Braces & Orthodontics",
      nameAm: "የጥርስ ማስተካከያ",
      nameOm: "Ilkaan Sirreessuu",
      category: "Orthodontics",
      defaultPriceEtb: 38000,
      defaultDurationMin: 45,
    },
    {
      slug: "tooth-extraction",
      nameEn: "Tooth Extraction",
      nameAm: "የጥርስ ማውጣት",
      nameOm: "Ilkaan Buqqisuu",
      category: "Oral Surgery",
      defaultPriceEtb: 1800,
      defaultDurationMin: 30,
    },
    {
      slug: "teeth-cleaning",
      nameEn: "Teeth Cleaning",
      nameAm: "የጥርስ ማጽዳት",
      nameOm: "Ilkaan Qulqulleessuu",
      category: "Preventive Care",
      defaultPriceEtb: 2200,
      defaultDurationMin: 30,
    },
    {
      slug: "crowns-bridges",
      nameEn: "Crowns & Bridges",
      nameAm: "የጥርስ ክራውንና ድልድይ",
      nameOm: "Gonfoo fi Riqicha Ilkaanii",
      category: "Prosthodontics",
      defaultPriceEtb: 12000,
      defaultDurationMin: 45,
    },
    {
      slug: "ceramic-zirconia",
      nameEn: "Ceramic & Zirconia Restorations",
      nameAm: "የሴራሚክ ዚርኮኒያ ጥርስ",
      nameOm: "Ilkaan Seraamikii / Zirkooniyaa",
      category: "Prosthodontics",
      defaultPriceEtb: 16500,
      defaultDurationMin: 45,
    },
  ];
  for (const s of services) {
    await prisma.serviceCatalog.upsert({
      where: { slug: s.slug },
      update: {},
      create: s,
    });
  }

  // 5. Synthetic Demo Patients
  const patients = [
    {
      patientCode: "FEN-1001",
      fullName: "Abebe Bikila (Synthetic Demo)",
      phone: "+251 911 234 501",
      email: "abebe.demo@example.com",
      dateOfBirth: "1990-04-12",
      gender: "Male",
      address: "Bole Sub-City, Addis Ababa",
      emergencyContactName: "Almaz Bikila",
      emergencyContactPhone: "+251 911 234 599",
      medicalHistory: "No chronic systemic illness reported.",
      allergies: "Penicillin (Mild rash)",
      medicalAlerts: "Penicillin allergy — use alternative antibiotic if needed.",
      dentalHistory: "Previous composite filling on #16.",
    },
    {
      patientCode: "FEN-1002",
      fullName: "Hanna Mekonnen (Synthetic Demo)",
      phone: "+251 911 234 502",
      email: "hanna.demo@example.com",
      dateOfBirth: "1996-09-23",
      gender: "Female",
      address: "Goro, Bole Sub-City, Addis Ababa",
      emergencyContactName: "Mekonnen Desta",
      emergencyContactPhone: "+251 911 234 598",
      medicalHistory: "Healthy.",
      allergies: "None known",
      dentalHistory: "Interested in orthodontic alignment.",
    },
    {
      patientCode: "FEN-1003",
      fullName: "Chaltu Gemechu (Synthetic Demo)",
      phone: "+251 911 234 503",
      dateOfBirth: "1984-01-17",
      gender: "Female",
      address: "Ayat, Addis Ababa",
      medicalHistory: "Controlled hypertension (Amlodipine 5mg daily).",
      currentMedications: "Amlodipine 5mg",
      medicalAlerts: "Monitor BP prior to surgical extraction or implant.",
      dentalHistory: "Missing #36, interested in implant restoration.",
    },
    {
      patientCode: "FEN-1004",
      fullName: "Samuel Tesfaye (Synthetic Demo)",
      phone: "+251 911 234 504",
      dateOfBirth: "2008-06-05",
      gender: "Male",
      address: "CMC, Addis Ababa",
      emergencyContactName: "Tesfaye Hailu",
      emergencyContactPhone: "+251 911 234 597",
      medicalHistory: "Healthy.",
      allergies: "None known",
      dentalHistory: "Mixed/permanent dentition orthodontic check.",
    },
  ];

  for (const p of patients) {
    await prisma.patient.upsert({
      where: { patientCode: p.patientCode },
      update: {},
      create: p,
    });
  }

  const p1 = await prisma.patient.findUniqueOrThrow({ where: { patientCode: "FEN-1001" } });
  const p2 = await prisma.patient.findUniqueOrThrow({ where: { patientCode: "FEN-1002" } });
  const p3 = await prisma.patient.findUniqueOrThrow({ where: { patientCode: "FEN-1003" } });

  // 6. Appointments for today
  const existingAppts = await prisma.appointment.count();
  if (existingAppts === 0) {
    const today = new Date();
    const mkTime = (h: number, m: number, dayOffset = 0) => {
      const d = new Date(today);
      d.setDate(d.getDate() + dayOffset);
      d.setHours(h, m, 0, 0);
      return d;
    };

    await prisma.appointment.createMany({
      data: [
        {
          patientId: p1.id,
          dentistId: drNatinael.id,
          chairId: chair1.id,
          serviceSlug: "teeth-cleaning",
          serviceName: "Teeth Cleaning",
          appointmentType: "TREATMENT",
          scheduledStart: mkTime(9, 0),
          scheduledEnd: mkTime(9, 30),
          status: "COMPLETED",
          source: "RECEPTION",
        },
        {
          patientId: p2.id,
          dentistId: drDawit.id,
          chairId: chair2.id,
          serviceSlug: "braces-orthodontics",
          serviceName: "Braces & Orthodontics",
          appointmentType: "FOLLOW_UP",
          scheduledStart: mkTime(10, 0),
          scheduledEnd: mkTime(10, 45),
          status: "CHECKED_IN",
          source: "RECEPTION",
        },
        {
          patientId: p3.id,
          dentistId: drNatinael.id,
          chairId: chair1.id,
          serviceSlug: "dental-implants",
          serviceName: "Dental Implants",
          appointmentType: "CONSULTATION",
          scheduledStart: mkTime(11, 30),
          scheduledEnd: mkTime(12, 30),
          status: "CONFIRMED",
          source: "WHATSAPP",
        },
        {
          guestName: "Dawit Solomon (Web Request)",
          guestPhone: "+251 911 555 888",
          dentistId: drNatinael.id,
          serviceSlug: "ceramic-zirconia",
          serviceName: "Ceramic & Zirconia Restorations",
          appointmentType: "CONSULTATION",
          scheduledStart: mkTime(14, 0, 1),
          scheduledEnd: mkTime(14, 45, 1),
          status: "PENDING_REQUEST",
          source: "PUBLIC_WEB",
          notes: "Requested assessment for upper front zirconia crown.",
        },
      ],
    });
  }

  // 7. Odontogram Tooth Records (FDI)
  const existingTeeth = await prisma.toothRecord.count();
  if (existingTeeth === 0) {
    await prisma.toothRecord.createMany({
      data: [
        {
          patientId: p1.id,
          fdiNumber: 16,
          dentitionType: "PERMANENT",
          surfaces: "O,M",
          category: "EXISTING",
          condition: "Composite Filling",
          notes: "Intact restoration",
        },
        {
          patientId: p1.id,
          fdiNumber: 36,
          dentitionType: "PERMANENT",
          surfaces: "O",
          category: "PROPOSED",
          condition: "Caries",
          procedureName: "Composite Restoration",
        },
        {
          patientId: p3.id,
          fdiNumber: 36,
          dentitionType: "PERMANENT",
          category: "EXISTING",
          condition: "Missing",
          notes: "Extracted 2 years ago",
        },
        {
          patientId: p3.id,
          fdiNumber: 36,
          dentitionType: "PERMANENT",
          category: "PROPOSED",
          condition: "Edentulous Space",
          procedureName: "Dental Implant + Zirconia Crown",
        },
      ],
    });
  }

  // 8. Treatment Plan & Invoice (ETB)
  const existingPlans = await prisma.treatmentPlan.count();
  if (existingPlans === 0) {
    const plan = await prisma.treatmentPlan.create({
      data: {
        patientId: p3.id,
        dentistId: drNatinael.id,
        title: "Mandibular Left First Molar (#36) Implant Rehabilitation",
        diagnosis: "Partial edentulism at #36",
        affectedTeeth: "36",
        procedureName: "Dental Implant Placement + Zirconia Crown",
        priority: "ROUTINE",
        estimatedCostEtb: 45000,
        sessionsPlanned: 3,
        sessionsCompleted: 1,
        status: "APPROVED",
        patientConsent: true,
        consentSignedAt: new Date(),
      },
    });

    const inv = await prisma.invoice.create({
      data: {
        invoiceNumber: "INV-2026-0001",
        patientId: p3.id,
        treatmentPlanId: plan.id,
        subtotalEtb: 45000,
        discountEtb: 0,
        totalEtb: 45000,
        paidEtb: 20000,
        balanceEtb: 25000,
        status: "PARTIAL",
        items: {
          create: [
            {
              description: "Dental Implant Fixture & Surgical Placement",
              toothRef: "36",
              quantity: 1,
              unitPrice: 30000,
              lineTotal: 30000,
            },
            {
              description: "Custom Abutment & Zirconia Crown",
              toothRef: "36",
              quantity: 1,
              unitPrice: 15000,
              lineTotal: 15000,
            },
          ],
        },
      },
    });

    await prisma.payment.create({
      data: {
        receiptNumber: "RCP-2026-0001",
        invoiceId: inv.id,
        amountEtb: 20000,
        method: "CBE_BIRR",
        referenceNumber: "FT26340FENAN01",
        receivedById: receptionist.id,
        notes: "Initial surgical deposit",
      },
    });
  }

  // 9. Inventory Items
  const inventoryItems = [
    {
      sku: "FEN-INV-001",
      name: "Composite Resin A2 Syringe",
      category: "Restorative Materials",
      supplier: "Addis MedSupply PLC",
      unit: "Syringe",
      quantityOnHand: 18,
      reorderLevel: 6,
      unitCostEtb: 1450,
      expiryDate: "2027-08-30",
    },
    {
      sku: "FEN-INV-002",
      name: "Lidocaine 2% w/ Epinephrine Cartridges (Box/50)",
      category: "Anesthetics",
      supplier: "EthioPharma Dental",
      unit: "Box",
      quantityOnHand: 4,
      reorderLevel: 5,
      unitCostEtb: 2800,
      expiryDate: "2027-03-15",
    },
    {
      sku: "FEN-INV-003",
      name: "Nitrile Examination Gloves (Box/100)",
      category: "Infection Control",
      supplier: "Addis MedSupply PLC",
      unit: "Box",
      quantityOnHand: 32,
      reorderLevel: 10,
      unitCostEtb: 650,
      expiryDate: "2028-01-20",
    },
    {
      sku: "FEN-INV-004",
      name: "Orthodontic Self-Ligating Bracket Kit",
      category: "Orthodontics",
      supplier: "Bole Dental Imports",
      unit: "Kit",
      quantityOnHand: 9,
      reorderLevel: 4,
      unitCostEtb: 4200,
      expiryDate: "2029-12-31",
    },
  ];
  for (const item of inventoryItems) {
    await prisma.inventoryItem.upsert({
      where: { sku: item.sku },
      update: {},
      create: item,
    });
  }

  // 10. Dental Lab Case
  const existingLab = await prisma.labCase.count();
  if (existingLab === 0) {
    await prisma.labCase.create({
      data: {
        patientId: p3.id,
        dentistId: drNatinael.id,
        procedure: "Zirconia Crown (#36) Shade A2",
        laboratoryName: "Addis Precision Dental Lab",
        submissionDate: new Date().toISOString().slice(0, 10),
        expectedDelivery: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
        status: "IN_LAB",
        costEtb: 4800,
        notes: "Check marginal fit and occlusion",
      },
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

