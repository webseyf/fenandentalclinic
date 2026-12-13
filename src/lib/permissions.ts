export type UserRole =
  | "SUPER_ADMIN"
  | "CLINIC_MANAGER"
  | "DENTIST"
  | "DENTAL_ASSISTANT"
  | "RECEPTIONIST"
  | "ACCOUNTANT"
  | "INVENTORY_MANAGER"
  | "LAB_STAFF";

export const ALL_ROLES: { value: UserRole; label: string; description: string }[] = [
  { value: "SUPER_ADMIN", label: "Super Admin", description: "Full system, clinical, financial, backup & security control" },
  { value: "CLINIC_MANAGER", label: "Clinic Manager", description: "Operations, staff, services, billing, inventory, lab, reports & settings" },
  { value: "DENTIST", label: "Dentist", description: "Clinical charts, odontograms, treatment plans, prescriptions & assigned lab cases" },
  { value: "DENTAL_ASSISTANT", label: "Dental Assistant", description: "Assist chairside, imaging upload, inventory view & lab tracking" },
  { value: "RECEPTIONIST", label: "Receptionist", description: "Patient registration, appointments, reception queue, feedback & front-desk billing" },
  { value: "ACCOUNTANT", label: "Accountant", description: "Invoices, payments, refunds, expenses, daily closing & financial reports" },
  { value: "INVENTORY_MANAGER", label: "Inventory Manager", description: "Materials, stock movements, expiry alerts & inventory reports" },
  { value: "LAB_STAFF", label: "Laboratory Staff", description: "Manage assigned dental laboratory cases, statuses & lab notes" },
];

export type Permission =
  | "dashboard:view"
  | "reception:manage"
  | "patients:view"
  | "patients:write"
  | "appointments:view"
  | "appointments:write"
  | "clinical:view"
  | "clinical:write"
  | "clinical:finalize"
  | "prescriptions:issue"
  | "treatment_plans:write"
  | "imaging:view"
  | "imaging:write"
  | "billing:view"
  | "billing:write"
  | "billing:edit"
  | "billing:discount"
  | "billing:refund"
  | "billing:reverse"
  | "expenses:view"
  | "expenses:write"
  | "expenses:approve"
  | "closing:manage"
  | "inventory:view"
  | "inventory:write"
  | "lab:manage"
  | "lab:finance"
  | "feedback:manage"
  | "feedback:publish"
  | "services:manage"
  | "staff:manage"
  | "reports:view"
  | "reports:export"
  | "settings:manage"
  | "backups:manage"
  | "audit:view";

export const ALL_PERMISSIONS: { key: Permission; group: string; label: string }[] = [
  { key: "dashboard:view", group: "Operations", label: "View Dashboard" },
  { key: "reception:manage", group: "Operations", label: "Manage Reception & Queue" },
  { key: "patients:view", group: "Patients", label: "View Patients" },
  { key: "patients:write", group: "Patients", label: "Register & Edit Patients" },
  { key: "appointments:view", group: "Appointments", label: "View Appointments" },
  { key: "appointments:write", group: "Appointments", label: "Create & Update Appointments" },
  { key: "clinical:view", group: "Clinical", label: "View Clinical Records & Odontogram" },
  { key: "clinical:write", group: "Clinical", label: "Write Clinical Notes & Odontogram" },
  { key: "clinical:finalize", group: "Clinical", label: "Finalize & Sign Clinical Visits" },
  { key: "prescriptions:issue", group: "Clinical", label: "Issue Prescriptions" },
  { key: "treatment_plans:write", group: "Clinical", label: "Create & Edit Treatment Plans" },
  { key: "imaging:view", group: "Imaging", label: "View Imaging & Clinical Docs" },
  { key: "imaging:write", group: "Imaging", label: "Upload Imaging & Clinical Docs" },
  { key: "billing:view", group: "Finance", label: "View Invoices & Payments" },
  { key: "billing:write", group: "Finance", label: "Create Invoices & Record Payments" },
  { key: "billing:edit", group: "Finance", label: "Edit Draft Invoices & Void Invoices" },
  { key: "billing:discount", group: "Finance", label: "Apply Invoice Discounts" },
  { key: "billing:refund", group: "Finance", label: "Issue Refunds" },
  { key: "billing:reverse", group: "Finance", label: "Reverse Payments" },
  { key: "expenses:view", group: "Finance", label: "View Expenses" },
  { key: "expenses:write", group: "Finance", label: "Record Expenses" },
  { key: "expenses:approve", group: "Finance", label: "Approve/Reject Expenses" },
  { key: "closing:manage", group: "Finance", label: "Perform Daily Cash Closing" },
  { key: "inventory:view", group: "Inventory", label: "View Inventory" },
  { key: "inventory:write", group: "Inventory", label: "Manage Inventory & Stock Moves" },
  { key: "lab:manage", group: "Laboratory", label: "Manage Lab Cases & Statuses" },
  { key: "lab:finance", group: "Laboratory", label: "Manage Lab Case Costs & Payments" },
  { key: "feedback:manage", group: "Feedback", label: "Review Patient Feedback" },
  { key: "feedback:publish", group: "Feedback", label: "Approve & Publish Testimonials" },
  { key: "services:manage", group: "Administration", label: "Manage Services & Pricing" },
  { key: "staff:manage", group: "Administration", label: "Manage Staff, Dentists & Roles" },
  { key: "reports:view", group: "Reporting", label: "View Reports & Analytics" },
  { key: "reports:export", group: "Reporting", label: "Export Reports (PDF / Excel / CSV)" },
  { key: "settings:manage", group: "Administration", label: "Manage Clinic Settings" },
  { key: "backups:manage", group: "Administration", label: "Manage Full Backups & Restoration" },
  { key: "audit:view", group: "Administration", label: "View Security & Financial Audit Logs" },
];

export const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  SUPER_ADMIN: ALL_PERMISSIONS.map((p) => p.key),
  CLINIC_MANAGER: [
    "dashboard:view",
    "reception:manage",
    "patients:view",
    "patients:write",
    "appointments:view",
    "appointments:write",
    "clinical:view",
    "imaging:view",
    "billing:view",
    "billing:write",
    "billing:edit",
    "billing:discount",
    "billing:refund",
    "billing:reverse",
    "expenses:view",
    "expenses:write",
    "expenses:approve",
    "closing:manage",
    "inventory:view",
    "inventory:write",
    "lab:manage",
    "lab:finance",
    "feedback:manage",
    "feedback:publish",
    "services:manage",
    "staff:manage",
    "reports:view",
    "reports:export",
    "settings:manage",
    "audit:view",
  ],
  DENTIST: [
    "dashboard:view",
    "patients:view",
    "patients:write",
    "appointments:view",
    "appointments:write",
    "clinical:view",
    "clinical:write",
    "clinical:finalize",
    "prescriptions:issue",
    "treatment_plans:write",
    "imaging:view",
    "imaging:write",
    "lab:manage",
    "billing:view",
    "reports:view",
  ],
  DENTAL_ASSISTANT: [
    "dashboard:view",
    "patients:view",
    "appointments:view",
    "clinical:view",
    "imaging:view",
    "imaging:write",
    "inventory:view",
    "lab:manage",
  ],
  RECEPTIONIST: [
    "dashboard:view",
    "reception:manage",
    "patients:view",
    "patients:write",
    "appointments:view",
    "appointments:write",
    "billing:view",
    "billing:write",
    "feedback:manage",
  ],
  ACCOUNTANT: [
    "dashboard:view",
    "patients:view",
    "billing:view",
    "billing:write",
    "billing:edit",
    "billing:discount",
    "billing:refund",
    "billing:reverse",
    "expenses:view",
    "expenses:write",
    "expenses:approve",
    "closing:manage",
    "lab:finance",
    "reports:view",
    "reports:export",
    "inventory:view",
    "audit:view",
  ],
  INVENTORY_MANAGER: [
    "dashboard:view",
    "inventory:view",
    "inventory:write",
    "expenses:view",
    "expenses:write",
    "reports:view",
  ],
  LAB_STAFF: [
    "dashboard:view",
    "lab:manage",
    "patients:view",
    "reports:view",
  ],
};

export function hasDefaultPermission(role: string, permission: Permission): boolean {
  const perms = DEFAULT_ROLE_PERMISSIONS[role as UserRole];
  if (!perms) return false;
  return perms.includes(permission);
}

