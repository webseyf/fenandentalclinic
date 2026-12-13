import { PrismaClient, UserRole } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

const SEED_ROLE_PERMISSIONS: Record<string, string[]> = {
  SUPER_ADMIN: [
    "dashboard:view", "reception:manage", "patients:view", "patients:write",
    "appointments:view", "appointments:write", "clinical:view", "clinical:write",
    "clinical:finalize", "prescriptions:issue", "treatment_plans:write",
    "imaging:view", "imaging:write", "billing:view", "billing:write",
    "billing:edit", "billing:discount", "billing:refund", "billing:reverse",
    "expenses:view", "expenses:write", "expenses:approve", "closing:manage",
    "inventory:view", "inventory:write", "lab:manage", "lab:finance",
    "feedback:manage", "feedback:publish", "services:manage", "staff:manage",
    "reports:view", "reports:export", "settings:manage", "backups:manage", "audit:view",
  ],
  CLINIC_MANAGER: [
    "dashboard:view", "reception:manage", "patients:view", "patients:write",
    "appointments:view", "appointments:write", "clinical:view", "imaging:view",
    "billing:view", "billing:write", "billing:edit", "billing:discount",
    "billing:refund", "billing:reverse", "expenses:view", "expenses:write",
    "expenses:approve", "closing:manage", "inventory:view", "inventory:write",
    "lab:manage", "lab:finance", "feedback:manage", "feedback:publish",
    "services:manage", "staff:manage", "reports:view", "reports:export",
    "settings:manage", "audit:view",
  ],
  DENTIST: [
    "dashboard:view", "patients:view", "patients:write", "appointments:view",
    "appointments:write", "clinical:view", "clinical:write", "clinical:finalize",
    "prescriptions:issue", "treatment_plans:write", "imaging:view",
    "imaging:write", "lab:manage", "billing:view", "reports:view",
  ],
  DENTAL_ASSISTANT: [
    "dashboard:view", "patients:view", "appointments:view", "clinical:view",
    "imaging:view", "imaging:write", "inventory:view", "lab:manage",
  ],
  RECEPTIONIST: [
    "dashboard:view", "reception:manage", "patients:view", "patients:write",
    "appointments:view", "appointments:write", "billing:view", "billing:write",
    "feedback:manage",
  ],
  ACCOUNTANT: [
    "dashboard:view", "patients:view", "billing:view", "billing:write",
    "billing:edit", "billing:discount", "billing:refund", "billing:reverse",
    "expenses:view", "expenses:write", "expenses:approve", "closing:manage",
    "lab:finance", "reports:view", "reports:export", "inventory:view", "audit:view",
  ],
  INVENTORY_MANAGER: [
    "dashboard:view", "inventory:view", "inventory:write", "expenses:view",
    "expenses:write", "reports:view",
  ],
  LAB_STAFF: ["dashboard:view", "lab:manage", "patients:view", "reports:view"],
};

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

const DEFAULT_WORKING_HOURS = {
  monday: { open: "08:30", close: "18:00", closed: false },
  tuesday: { open: "08:30", close: "18:00", closed: false },
  wednesday: { open: "08:30", close: "18:00", closed: false },
  thursday: { open: "08:30", close: "18:00", closed: false },
  friday: { open: "08:30", close: "18:00", closed: false },
  saturday: { open: "08:30", close: "18:00", closed: false },
  sunday: { open: "09:00", close: "13:00", closed: true },
};

async function main() {
  console.log("Seeding Fenan Dental Clinic database...");

  // 1. Clinic Settings
  await prisma.clinicSetting.upsert({
    where: { id: "default" },
    update: {
      workingHoursJson: JSON.stringify(DEFAULT_WORKING_HOURS),
    },
    create: {
      id: "default",
      clinicName: "Fenan Dental Clinic",
      tagline: "Patient-centered dental care.",
      phone: "+251 912 819 999",
      email: "support@fenandentalclinic.com",
      websiteUrl: "https://fenandentalclinic.com",
      address: "Goro Adebabay / Goro Square (Mesgid), Addis Ababa, Ethiopia",
      workingHours: "Mon – Sat: 8:30 AM – 6:00 PM (Please call to confirm holiday hours)",
      workingHoursJson: JSON.stringify(DEFAULT_WORKING_HOURS),
      currency: "ETB",
      timezone: "Africa/Addis_Ababa",
      defaultSlotMinutes: 30,
      bookingWindowDays: 30,
      paymentMethods: "Cash, Telebirr, CBE Birr, Bank Transfer, POS Card",
      invoicePrefix: "INV",
      receiptPrefix: "RCP",
      receiptFooterText: "Thank you for trusting Fenan Dental Clinic · Goro Adebabay, Addis Ababa.",
    },
  });

  await prisma.backupConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      autoBackupEnabled: false,
      frequency: "DAILY",
      retentionCount: 10,
      autoUploadGdrive: false,
    },
  });

  // 1b. Default Role Permission Configs
  for (const [role, perms] of Object.entries(SEED_ROLE_PERMISSIONS)) {
    await prisma.rolePermissionConfig.upsert({
      where: { role: role as UserRole },
      update: {},
      create: {
        role: role as UserRole,
        permissionsJson: JSON.stringify(perms),
      },
    });
  }

  // 2. Staff Users
  const usersData = [
    {
      email: "dr.natinael@fenandentalclinic.com",
      fullName: "Dr. Natinael Emito",
      phone: "+251 912 819 999",
      role: "SUPER_ADMIN",
      staffCategory: "Clinical Director & Dentist",
      title: "DDS, Clinic Founder",
      specialty: "Clinic Founder & Dental Surgeon",
      qualifications: "Doctor of Dental Surgery (DDS)",
      isDentist: true,
      isAvailableOnline: true,
      bio: "Founder of Fenan Dental Clinic in Goro Adebabay, Addis Ababa, committed to patient-centered dental care.",
      workingHoursJson: JSON.stringify(DEFAULT_WORKING_HOURS),
    },
    {
      email: "manager@fenandentalclinic.com",
      fullName: "Selamawit Tadesse",
      phone: "+251 911 000 101",
      role: "CLINIC_MANAGER",
      staffCategory: "Administration",
      specialty: "Clinic Operations Manager",
      isDentist: false,
      isAvailableOnline: false,
    },
    {
      email: "dentist2@fenandentalclinic.com",
      fullName: "Dr. Dawit Bekele",
      phone: "+251 911 000 102",
      role: "DENTIST",
      staffCategory: "Dentist",
      title: "DDS, Orthodontic Specialist",
      specialty: "Orthodontics & Restorative Care",
      qualifications: "DDS, Certificate in Orthodontics",
      isDentist: true,
      isAvailableOnline: true,
      workingHoursJson: JSON.stringify(DEFAULT_WORKING_HOURS),
    },
    {
      email: "reception@fenandentalclinic.com",
      fullName: "Tigist Alemu",
      phone: "+251 911 000 103",
      role: "RECEPTIONIST",
      staffCategory: "Front Desk",
      specialty: "Front Desk Coordinator",
      isDentist: false,
      isAvailableOnline: false,
    },
    {
      email: "assistant@fenandentalclinic.com",
      fullName: "Meron Girma",
      phone: "+251 911 000 104",
      role: "DENTAL_ASSISTANT",
      staffCategory: "Clinical Support",
      specialty: "Chairside Dental Assistant",
      isDentist: false,
      isAvailableOnline: false,
    },
    {
      email: "accountant@fenandentalclinic.com",
      fullName: "Yohannes Kebede",
      phone: "+251 911 000 105",
      role: "ACCOUNTANT",
      staffCategory: "Finance",
      specialty: "Finance & Billing Officer",
      isDentist: false,
      isAvailableOnline: false,
    },
    {
      email: "inventory@fenandentalclinic.com",
      fullName: "Birtukan Tesfaye",
      phone: "+251 911 000 106",
      role: "INVENTORY_MANAGER",
      staffCategory: "Supply Chain",
      specialty: "Materials & Sterilization Supply",
      isDentist: false,
      isAvailableOnline: false,
    },
    {
      email: "lab@fenandentalclinic.com",
      fullName: "Dawit Worku",
      phone: "+251 911 000 107",
      role: "LAB_STAFF",
      staffCategory: "Laboratory",
      specialty: "Dental Lab Coordinator",
      isDentist: false,
      isAvailableOnline: false,
    },
  ];

  for (const u of usersData) {
    const initialPw =
      process.env.SEED_INITIAL_PASSWORD ||
      `${crypto.randomBytes(9).toString("base64url")}A1!`;
    await prisma.user.upsert({
      where: { email: u.email },
      update: {
        isDentist: u.isDentist,
        staffCategory: u.staffCategory,
        title: u.title,
        qualifications: u.qualifications,
        workingHoursJson: u.workingHoursJson,
      },
      create: {
        ...u,
        role: u.role as UserRole,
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

  // 4. Service Categories (Comprehensive Dental Categories)
  const categoriesData = [
    { slug: "consultation", nameEn: "Consultation", nameAm: "ምክክር", nameOm: "Marii", sortOrder: 1 },
    { slug: "dental-examination", nameEn: "Dental Examination", nameAm: "የጥርስ ምርመራ", nameOm: "Qorannoo Ilkaanii", sortOrder: 2 },
    { slug: "cleaning-and-scaling", nameEn: "Cleaning and Scaling", nameAm: "የጥርስ ማጽዳት", nameOm: "Ilkaan Qulqulleessuu", sortOrder: 3 },
    { slug: "tooth-extraction", nameEn: "Tooth Extraction", nameAm: "የጥርስ ማውጣት", nameOm: "Ilkaan Buqqisuu", sortOrder: 4 },
    { slug: "root-canal-treatment", nameEn: "Root Canal Treatment", nameAm: "የጥርስ ሥር ሕክምና", nameOm: "Yaala Hidda Ilkaanii", sortOrder: 5 },
    { slug: "dental-fillings", nameEn: "Dental Fillings", nameAm: "የጥርስ መሙላት", nameOm: "Ilkaan Guutuu", sortOrder: 6 },
    { slug: "crowns-and-bridges", nameEn: "Crowns and Bridges", nameAm: "ክራውን እና ድልድይ", nameOm: "Gonfoo fi Riqicha", sortOrder: 7 },
    { slug: "dentures", nameEn: "Dentures", nameAm: "ሰው ሰራሽ ጥርስ", nameOm: "Ilkaan Buufamaa", sortOrder: 8 },
    { slug: "orthodontics", nameEn: "Orthodontics", nameAm: "የጥርስ ማስተካከያ (ብሬስ)", nameOm: "Ilkaan Sirreessuu", sortOrder: 9 },
    { slug: "dental-implants", nameEn: "Dental Implants", nameAm: "የጥርስ ተከላ", nameOm: "Ilkaan Bakka Buusuu", sortOrder: 10 },
    { slug: "cosmetic-dentistry", nameEn: "Cosmetic Dentistry", nameAm: "የጥርስ ውበት ሕክምና", nameOm: "Bareedina Ilkaanii", sortOrder: 11 },
    { slug: "pediatric-dentistry", nameEn: "Pediatric Dentistry", nameAm: "የልጆች የጥርስ ሕክምና", nameOm: "Yaala Ilkaan Daa'immanii", sortOrder: 12 },
    { slug: "emergency-dental", nameEn: "Emergency Dental Procedures", nameAm: "ድንገተኛ የጥርስ ሕክምና", nameOm: "Yaala Ariifachiisaa", sortOrder: 13 },
  ];

  const catMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const saved = await prisma.serviceCategory.upsert({
      where: { slug: cat.slug },
      update: { nameEn: cat.nameEn, nameAm: cat.nameAm, nameOm: cat.nameOm, sortOrder: cat.sortOrder },
      create: cat,
    });
    catMap.set(cat.slug, saved.id);
  }

  // 5. Service Catalogue
  const services = [
    {
      slug: "dental-consultation",
      nameEn: "Comprehensive Dental Consultation",
      nameAm: "አጠቃላይ የጥርስ ምክክር",
      nameOm: "Qorannoo fi Marii Ilkaanii",
      category: "Consultation",
      categoryId: catMap.get("consultation"),
      descriptionEn: "Initial oral assessment, medical history review, and personalized treatment discussion.",
      defaultPriceEtb: 800,
      defaultDurationMin: 30,
      dentists: [drNatinael.id, drDawit.id],
    },
    {
      slug: "dental-implants",
      nameEn: "Dental Implants",
      nameAm: "የጥርስ ተከላ",
      nameOm: "Ilkaan Bakka Buusuu",
      category: "Dental Implants",
      categoryId: catMap.get("dental-implants"),
      descriptionEn: "Biocompatible titanium implant placement for fixed, natural-feeling tooth replacement.",
      defaultPriceEtb: 45000,
      defaultDurationMin: 60,
      dentists: [drNatinael.id],
    },
    {
      slug: "braces-orthodontics",
      nameEn: "Braces & Orthodontics",
      nameAm: "የጥርስ ማስተካከያ",
      nameOm: "Ilkaan Sirreessuu",
      category: "Orthodontics",
      categoryId: catMap.get("orthodontics"),
      descriptionEn: "Comprehensive orthodontic alignment for crowded, spaced, or misaligned teeth.",
      defaultPriceEtb: 38000,
      defaultDurationMin: 45,
      dentists: [drDawit.id, drNatinael.id],
    },
    {
      slug: "tooth-extraction",
      nameEn: "Tooth Extraction",
      nameAm: "የጥርስ ማውጣት",
      nameOm: "Ilkaan Buqqisuu",
      category: "Tooth Extraction",
      categoryId: catMap.get("tooth-extraction"),
      descriptionEn: "Gentle, sterile simple and surgical tooth removal including impacted wisdom teeth.",
      defaultPriceEtb: 1800,
      defaultDurationMin: 30,
      dentists: [drNatinael.id, drDawit.id],
    },
    {
      slug: "teeth-cleaning",
      nameEn: "Teeth Cleaning",
      nameAm: "የጥርስ ማጽዳት",
      nameOm: "Ilkaan Qulqulleessuu",
      category: "Cleaning and Scaling",
      categoryId: catMap.get("cleaning-and-scaling"),
      descriptionEn: "Ultrasonic scaling and polishing to remove plaque, tartar, and extrinsic stains.",
      defaultPriceEtb: 2200,
      defaultDurationMin: 30,
      dentists: [drNatinael.id, drDawit.id],
    },
    {
      slug: "composite-filling",
      nameEn: "Composite Dental Filling",
      nameAm: "የጥርስ መሙላት (ኮምፖዚት)",
      nameOm: "Ilkaan Guutuu (Composite)",
      category: "Dental Fillings",
      categoryId: catMap.get("dental-fillings"),
      descriptionEn: "Tooth-colored composite restoration for dental caries and minor fractures.",
      defaultPriceEtb: 2500,
      defaultDurationMin: 45,
      dentists: [drNatinael.id, drDawit.id],
    },
    {
      slug: "root-canal-therapy",
      nameEn: "Root Canal Treatment (RCT)",
      nameAm: "የጥርስ ሥር ሕክምና",
      nameOm: "Yaala Hidda Ilkaanii",
      category: "Root Canal Treatment",
      categoryId: catMap.get("root-canal-treatment"),
      descriptionEn: "Endodontic cleaning, disinfection, and obturation to save infected teeth.",
      defaultPriceEtb: 6500,
      defaultDurationMin: 60,
      dentists: [drNatinael.id],
    },
    {
      slug: "crowns-bridges",
      nameEn: "Crowns & Bridges",
      nameAm: "የጥርስ ክራውንና ድልድይ",
      nameOm: "Gonfoo fi Riqicha Ilkaanii",
      category: "Crowns and Bridges",
      categoryId: catMap.get("crowns-and-bridges"),
      descriptionEn: "Custom prosthetic crowns and fixed bridges fabricated with partner dental labs.",
      defaultPriceEtb: 12000,
      defaultDurationMin: 45,
      dentists: [drNatinael.id, drDawit.id],
    },
    {
      slug: "ceramic-zirconia",
      nameEn: "Ceramic & Zirconia Restorations",
      nameAm: "የሴራሚክ ዚርኮኒያ ጥርስ",
      nameOm: "Ilkaan Seraamikii / Zirkooniyaa",
      category: "Crowns and Bridges",
      categoryId: catMap.get("crowns-and-bridges"),
      descriptionEn: "Metal-free high-strength ceramic and zirconia crowns and aesthetic veneers.",
      defaultPriceEtb: 16500,
      defaultDurationMin: 45,
      dentists: [drNatinael.id],
    },
  ];

  for (const s of services) {
    const { dentists, ...svcData } = s;
    const saved = await prisma.serviceCatalog.upsert({
      where: { slug: svcData.slug },
      update: {
        categoryId: svcData.categoryId,
        category: svcData.category,
        descriptionEn: svcData.descriptionEn,
      },
      create: svcData,
    });
    for (const dentistId of dentists) {
      await prisma.serviceDentist.upsert({
        where: { serviceId_dentistId: { serviceId: saved.id, dentistId } },
        update: {},
        create: { serviceId: saved.id, dentistId },
      });
    }
  }

  // 6. Expense Categories
  const expenseCategories = [
    { name: "Dental Materials & Supplies", description: "Restorative resins, anesthetics, impression materials, consumables" },
    { name: "Dental Laboratory Fees", description: "Partner lab fabrication charges for crowns, bridges, dentures, ortho" },
    { name: "Staff Payroll & Allowances", description: "Monthly staff salaries, clinical allowances, and bonuses" },
    { name: "Rent & Facility Utilities", description: "Clinic rent, electricity, water, internet, generator fuel" },
    { name: "Equipment & Maintenance", description: "Dental chair servicing, autoclave calibration, handpiece repair" },
    { name: "Sterilization & Infection Control", description: "Disinfectants, pouches, PPE, biohazard disposal" },
    { name: "Administrative & Marketing", description: "Office supplies, printing, software, patient outreach" },
  ];
  for (const ec of expenseCategories) {
    await prisma.expenseCategory.upsert({
      where: { name: ec.name },
      update: {},
      create: ec,
    });
  }

  // 7. Dental Laboratories
  const lab1 = await prisma.dentalLaboratory.upsert({
    where: { name: "Addis Precision Dental Lab" },
    update: {},
    create: {
      name: "Addis Precision Dental Lab",
      contactPerson: "Ato Girma Teshome",
      phone: "+251 911 223 344",
      address: "Bole Medhanialem, Addis Ababa",
      specialties: "Zirconia Crowns, E-max Veneers, Implant Abutments",
      defaultTurnaroundDays: 5,
    },
  });
  await prisma.dentalLaboratory.upsert({
    where: { name: "Bole Ceramic & Ortho Lab" },
    update: {},
    create: {
      name: "Bole Ceramic & Ortho Lab",
      contactPerson: "W/ro Kidist Mekuria",
      phone: "+251 911 334 455",
      address: "CMC Road, Addis Ababa",
      specialties: "PFM Bridges, Partial Dentures, Orthodontic Retainers",
      defaultTurnaroundDays: 4,
    },
  });

  // 8. Synthetic Demo Patients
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

  // 9. Appointments for today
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
          bookingRef: "BK-DEMO01",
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
          bookingRef: "BK-DEMO02",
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
          bookingRef: "BK-DEMO03",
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
          bookingRef: "BK-DEMO04",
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

  // 10. Odontogram Tooth Records (FDI)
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

  // 11. Treatment Plan & Invoice (ETB)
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
        dentistId: drNatinael.id,
        createdById: receptionist.id,
        subtotalEtb: 45000,
        discountEtb: 0,
        totalEtb: 45000,
        paidEtb: 20000,
        balanceEtb: 25000,
        status: "PARTIAL",
        finalizedAt: new Date(),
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

  // 12. Inventory Items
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

  // 13. Dental Lab Case
  const existingLab = await prisma.labCase.count();
  if (existingLab === 0) {
    const lc = await prisma.labCase.create({
      data: {
        caseNumber: "LAB-2026-0001",
        patientId: p3.id,
        dentistId: drNatinael.id,
        laboratoryId: lab1.id,
        laboratoryName: lab1.name,
        caseType: "IMPLANT_RESTORATION",
        procedure: "Zirconia Crown (#36) Shade A2",
        teeth: "36",
        shade: "A2",
        priority: "NORMAL",
        submissionDate: new Date().toISOString().slice(0, 10),
        expectedDelivery: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
        status: "IN_PROGRESS",
        estimatedCostEtb: 4800,
        actualCostEtb: 4800,
        paidEtb: 0,
        paymentStatus: "UNPAID",
        clinicalInstructions: "Custom zirconia crown on #36 implant abutment, verify occlusion.",
        notes: "Check marginal fit and occlusion",
      },
    });
    await prisma.labCaseStatusHistory.create({
      data: {
        labCaseId: lc.id,
        toStatus: "IN_PROGRESS",
        changedById: drNatinael.id,
        notes: "Initial lab fabrication in progress",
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
