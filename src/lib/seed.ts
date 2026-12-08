import bcrypt from "bcryptjs";
import { getDb } from "./db";

let seeded = false;

function ensureOfficeWorkflowRoles(db: ReturnType<typeof getDb>) {
  // Always ensure Receptionist, CEO, and Technician roles, workflow permissions, and starter accounts exist
  const workflowRoles = [
    ["receptionist", "Receptionist", "Receives all incoming quotation, assessment, and contact forms; assigns field assessment teams or forwards to Quote Approval"],
    ["ceo", "CEO / Managing Director", "Reviews approved requests and assessment findings, sets official pricing, approves quotations, and oversees finance"],
    ["finance_officer", "Financial Officer", "Manages client billing, confirms/voids payments, prints official receipts, and generates financial PDF reports"],
    ["field_supervisor", "Field Supervisor", "Supervises field agents and technicians, schedules jobs, tracks live work progress, and verifies job completion"],
    ["field_agent", "Field Agent", "Executes on-site assessments and assigned field jobs, logs progress updates, and reports completion from mobile"],
    ["technician", "Technician / Field Team", "Views assigned site assessments and approved jobs, logs assessment findings, and updates field execution status"],
  ];
  const insertRole = db.prepare("INSERT OR IGNORE INTO roles (slug, name, description) VALUES (?, ?, ?)");
  for (const r of workflowRoles) insertRole.run(r[0], r[1], r[2]);

  const workflowPerms = [
    ["workflow.receptionist", "Receptionist Intake & Routing", "Workflow"],
    ["workflow.technician", "Technician Assessments & Field Jobs", "Workflow"],
    ["workflow.ceo", "CEO Pricing & Final Approvals", "Workflow"],
    ["finance.manage", "Manage Finance, Jobs & Payments", "Finance"],
  ];
  const insertPerm = db.prepare("INSERT OR IGNORE INTO permissions (code, name, module) VALUES (?, ?, ?)");
  for (const p of workflowPerms) insertPerm.run(p[0], p[1], p[2]);

  const roleMap = new Map<string, number>();
  for (const row of db.prepare("SELECT id, slug FROM roles").all() as { id: number; slug: string }[]) {
    roleMap.set(row.slug, row.id);
  }
  const permMap = new Map<string, number>();
  for (const row of db.prepare("SELECT id, code FROM permissions").all() as { id: number; code: string }[]) {
    permMap.set(row.code, row.id);
  }

  const grants: Record<string, string[]> = {
    super_admin: ["workflow.receptionist", "workflow.technician", "workflow.ceo", "finance.manage"],
    receptionist: [
      "dashboard.view",
      "inquiries.view",
      "inquiries.manage",
      "workflow.receptionist",
      "appointments.manage",
      "messages.manage",
      "notifications.view",
      "customers.manage",
    ],
    ceo: [
      "dashboard.view",
      "inquiries.view",
      "inquiries.manage",
      "workflow.ceo",
      "finance.manage",
      "quotations.view",
      "quotations.manage",
      "customers.manage",
      "appointments.manage",
      "messages.manage",
      "careers.manage",
      "audit.view",
      "notifications.view",
    ],
    finance_officer: [
      "dashboard.view",
      "finance.manage",
      "customers.manage",
      "quotations.view",
      "quotations.manage",
      "workflow.ceo",
      "inquiries.view",
      "audit.view",
      "notifications.view",
    ],
    field_supervisor: [
      "dashboard.view",
      "inquiries.view",
      "inquiries.manage",
      "workflow.technician",
      "appointments.manage",
      "audit.view",
      "notifications.view",
    ],
    field_agent: [
      "dashboard.view",
      "inquiries.view",
      "workflow.technician",
      "appointments.manage",
      "notifications.view",
    ],
    technician: [
      "dashboard.view",
      "inquiries.view",
      "workflow.technician",
      "appointments.manage",
      "notifications.view",
    ],
  };

  const insertRolePerm = db.prepare("INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)");
  for (const [slug, codes] of Object.entries(grants)) {
    const rid = roleMap.get(slug);
    if (!rid) continue;
    for (const code of codes) {
      const pid = permMap.get(code);
      if (pid) insertRolePerm.run(rid, pid);
    }
  }

  // Starter staff accounts (only inserted if email does not already exist)
  const starterStaff = [
    ["receptionist@ecogreenliberia.com", "Reception@2026!", "Ecogreen Receptionist", "+231 888 603603", "receptionist"],
    ["ceo@ecogreenliberia.com", "Ceo@2026!", "Ecogreen CEO", "+231 888 603603", "ceo"],
    ["finance@ecogreenliberia.com", "Finance@2026!", "Ecogreen Financial Officer", "+231 888 603603", "finance_officer"],
    ["supervisor@ecogreenliberia.com", "Supervisor@2026!", "Ecogreen Field Supervisor", "+231 776 603603", "field_supervisor"],
    ["fieldagent@ecogreenliberia.com", "Field@2026!", "Ecogreen Field Agent", "+231 776 603603", "field_agent"],
    ["technician@ecogreenliberia.com", "Tech@2026!", "Ecogreen Field Technician", "+231 776 603603", "technician"],
  ] as const;

  const checkUser = db.prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(?)");
  const insertUser = db.prepare(
    "INSERT OR IGNORE INTO users (email, password_hash, full_name, phone, role_id) VALUES (?, ?, ?, ?, ?)"
  );
  for (const [email, pass, name, phone, slug] of starterStaff) {
    if (!checkUser.get(email) && roleMap.get(slug)) {
      insertUser.run(email, bcrypt.hashSync(pass, 10), name, phone, roleMap.get(slug)!);
    }
  }
}

export function ensureSeeded() {
  if (seeded) return;
  const db = getDb();

  const roleCount = db.prepare("SELECT COUNT(*) as count FROM roles").get() as { count: number };
  if (roleCount.count > 0) {
    ensureOfficeWorkflowRoles(db);
    seeded = true;
    return;
  }

  // 1. Roles
  const roles = [
    ["super_admin", "Super Administrator", "Full system configuration, user management, and all modules"],
    ["management", "Management", "Customer oversight, quotations, approvals, CRM, and reports"],
    ["operations_officer", "Operations Officer", "Service scheduling, appointments, and inquiry assignments"],
    ["customer_service", "Customer Service Officer", "Customer inquiries, contact messages, and communication"],
    ["content_manager", "Content Manager", "Website pages, services, projects, articles, FAQs, and media"],
    ["recruitment_officer", "Recruitment Officer", "Job listings and employment applications"],
    ["customer", "Customer", "Access only to own authorized account, quotations, and service records"],
  ];
  const insertRole = db.prepare("INSERT OR IGNORE INTO roles (slug, name, description) VALUES (?, ?, ?)");
  for (const r of roles) insertRole.run(r[0], r[1], r[2]);

  // 2. Permissions
  const permissions = [
    ["dashboard.view", "View Admin Dashboard", "Dashboard"],
    ["settings.manage", "Manage Company Settings", "Settings"],
    ["users.manage", "Manage Users & Roles", "Users"],
    ["audit.view", "View Audit Logs", "Audit"],
    ["inquiries.view", "View Service Requests", "CRM"],
    ["inquiries.manage", "Manage & Assign Service Requests", "CRM"],
    ["customers.manage", "Manage Customers & Properties", "CRM"],
    ["quotations.view", "View Quotations", "Quotations"],
    ["quotations.manage", "Create & Approve Quotations", "Quotations"],
    ["appointments.manage", "Schedule & Manage Appointments", "Operations"],
    ["content.manage", "Manage Services, Pages, Projects & Media", "Content"],
    ["testimonials.manage", "Manage Testimonials", "Content"],
    ["articles.manage", "Manage News & Insights", "Content"],
    ["careers.manage", "Manage Job Listings & Applications", "Recruitment"],
    ["messages.manage", "Manage Contact Messages", "Messages"],
    ["notifications.view", "View Notifications & Delivery Logs", "Notifications"],
    ["portal.access", "Access Customer Portal", "Portal"],
  ];
  const insertPerm = db.prepare("INSERT OR IGNORE INTO permissions (code, name, module) VALUES (?, ?, ?)");
  for (const p of permissions) insertPerm.run(p[0], p[1], p[2]);

  const roleMap = new Map<string, number>();
  for (const row of db.prepare("SELECT id, slug FROM roles").all() as { id: number; slug: string }[]) {
    roleMap.set(row.slug, row.id);
  }
  const permMap = new Map<string, number>();
  for (const row of db.prepare("SELECT id, code FROM permissions").all() as { id: number; code: string }[]) {
    permMap.set(row.code, row.id);
  }

  const rolePermissions: Record<string, string[]> = {
    super_admin: Array.from(permMap.keys()),
    management: [
      "dashboard.view", "inquiries.view", "inquiries.manage", "customers.manage",
      "quotations.view", "quotations.manage", "appointments.manage",
      "messages.manage", "testimonials.manage", "notifications.view", "audit.view",
    ],
    operations_officer: [
      "dashboard.view", "inquiries.view", "inquiries.manage", "appointments.manage",
      "quotations.view", "notifications.view",
    ],
    customer_service: [
      "dashboard.view", "inquiries.view", "inquiries.manage", "customers.manage",
      "messages.manage", "notifications.view",
    ],
    content_manager: [
      "dashboard.view", "content.manage", "testimonials.manage", "articles.manage",
    ],
    recruitment_officer: [
      "dashboard.view", "careers.manage", "notifications.view",
    ],
    customer: ["portal.access"],
  };

  const insertRolePerm = db.prepare("INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)");
  for (const [roleSlug, codes] of Object.entries(rolePermissions)) {
    const roleId = roleMap.get(roleSlug);
    if (!roleId) continue;
    for (const code of codes) {
      const permId = permMap.get(code);
      if (permId) insertRolePerm.run(roleId, permId);
    }
  }

  // 3. Default Users
  const adminHash = bcrypt.hashSync("Ecogreen@2026!", 10);
  const clientHash = bcrypt.hashSync("Client@2026!", 10);

  db.prepare(
    "INSERT OR IGNORE INTO users (email, password_hash, full_name, phone, role_id) VALUES (?, ?, ?, ?, ?)"
  ).run("admin@ecogreenliberia.com", adminHash, "Ecogreen Super Admin", "+231 888 603603", roleMap.get("super_admin")!);

  db.prepare(
    "INSERT OR IGNORE INTO users (email, password_hash, full_name, phone, role_id) VALUES (?, ?, ?, ?, ?)"
  ).run("client@ecogreenliberia.com", clientHash, "Corporate Portal Account", "+231 776 603603", roleMap.get("customer")!);

  // 4. Verified Company Settings (from official letterhead PDF & flyers — fully configurable in Admin)
  db.prepare(`
    INSERT OR IGNORE INTO company_settings (
      id, company_name, legal_name, slogan, alt_headline, established_year,
      address, operating_hours, phone_primary, phone_secondary, whatsapp_number,
      email_general, email_quotations, email_careers, website_domain,
      mcc_ppp_designation, customer_portal_enabled, show_testimonials, show_projects, email_configured
    ) VALUES (
      1, 'Ecogreen', 'ECO-GREEN Environmental & Waste Solutions Inc.',
      'Cleaner Spaces. Healthier Communities.', 'Professional Cleaning. Sustainable Solutions.', 2023,
      'Crown Prince Plaza, Congo Town, Tubman Blvd, Monrovia, Liberia',
      'Monday – Friday, 8:00 AM – 5:00 PM',
      '+231 888 603603', '+231 776 603603', '231888603603',
      'ecogreenlr@gmail.com', 'ecogreenlr@gmail.com', 'ecogreenlr@gmail.com', '',
      'Officially designated under the Monrovia City Corporation (MCC) Public-Private Partnership (PPP) Framework for District 7, Zone 1.',
      1, 0, 1, 0
    )
  `).run();

  // 5. Seven Dedicated Services (unified with Ecogreen's 4-Pillar Official Service Catalog)
  const services = [
    {
      slug: "janitorial-office-cleaning",
      name: "Corporate Janitorial & Sanitation Services",
      pillar: "Environmental Health & Sanitation",
      short_description:
        "Trained, uniformed sanitation personnel providing routine daily office upkeep, washroom hygiene management, and supervised commercial cleaning.",
      overview:
        "Ecogreen delivers reliable, routine janitorial and office cleaning solutions tailored to corporate headquarters, banks, government ministries, NGOs, and commercial complexes across Monrovia and beyond. Every cleaning team is trained, uniformed, and supervised under strict quality control standards.",
      scope: [
        "Daily office cleaning and workstation sanitization",
        "Corporate building and lobby cleaning",
        "Restroom sanitation and hygiene replenishment",
        "Floor cleaning, mopping, and surface maintenance",
        "Furniture dusting and glass partitioning care",
        "Reception area and conference room upkeep",
        "Waste bin management and internal segregation",
        "Scheduled janitorial services and long-term contracts",
      ],
      benefits: [
        "Uniformed, vetted, and professionally supervised staff",
        "Consistent quality control checklists and site inspections",
        "Flexible daytime or after-hours cleaning schedules",
        "Environmentally responsible, low-toxicity cleaning agents",
      ],
      target_customers: [
        "Corporate Offices & Banks",
        "Government Ministries & Agencies",
        "NGOs & International Organizations",
        "Commercial Complexes & Public Venues",
      ],
      process: [
        { step: "1. Consultation", detail: "Share your workspace size, headcount, and cleaning schedule requirements." },
        { step: "2. Site Assessment", detail: "Our operations team inspects your premises to determine staffing and consumables." },
        { step: "3. Tailored Proposal", detail: "Receive a transparent service plan and quotation in USD or LRD." },
        { step: "4. Supervised Delivery", detail: "Dedicated janitorial personnel maintain your workplace with routine supervisor audits." },
      ],
      faqs: [
        { q: "Can Ecogreen clean outside regular office hours?", a: "Yes. We schedule early morning, evening, or weekend janitorial shifts so your business operations remain uninterrupted." },
        { q: "Do you provide cleaning supplies and equipment?", a: "We can supply all commercial-grade equipment and eco-conscious cleaning products, or work with client-specified materials." },
      ],
      safety_note: "",
      image_url: "/images/ecogreen/flyer-services.jpg",
      icon_name: "Sparkles",
      meta_title: "Janitorial & Office Cleaning Services in Monrovia, Liberia | Ecogreen",
      meta_description: "Professional janitorial and daily office cleaning services in Monrovia and across Liberia by Ecogreen.",
      display_order: 1,
    },
    {
      slug: "deep-cleaning",
      name: "Industrial & Post-Construction Deep Sanitization",
      pillar: "Environmental Health & Sanitation",
      short_description:
        "Comprehensive, intensive sanitization for residential properties, offices, post-construction sites, kitchens, bathrooms, and move-in/move-out transitions.",
      overview:
        "When standard routine cleaning is not enough, Ecogreen's Deep Cleaning Services restore spaces to peak hygiene and presentation. We tackle ingrained dirt, high-touch areas, post-renovation residue, and hard-to-reach surfaces across residential, commercial, and institutional facilities.",
      scope: [
        "Residential and executive home deep cleaning",
        "Commercial office and institutional deep sanitization",
        "Kitchen degreasing and sanitary surface treatment",
        "Bathroom descaling, grouting, and disinfection",
        "Post-construction and post-renovation cleanup",
        "Move-in and move-out property turnover cleaning",
        "Window, glass facade, and frame cleaning",
        "Carpet, rug, and upholstery deep extraction",
        "Hard-to-reach ceiling fixtures, vents, and ledges",
      ],
      benefits: [
        "Thorough top-to-bottom restoration for healthier indoor environments",
        "Ideal for property handovers, seasonal resets, and post-build launches",
        "Supervised crew equipped for heavy-duty commercial and domestic tasks",
        "Safe handling of delicate surfaces, fixtures, and furnishings",
      ],
      target_customers: [
        "Homeowners & Residential Estates",
        "Construction Companies & Property Developers",
        "Hotels, Guesthouses & Restaurants",
        "Corporate Offices & Schools",
      ],
      process: [
        { step: "1. Scope Inquiry", detail: "Tell us the property type, condition, and target completion date." },
        { step: "2. Property Walkthrough", detail: "We evaluate square footage, surface materials, and heavy-cleaning zones." },
        { step: "3. Custom Quotation", detail: "We issue a detailed scope-of-work quotation with clear deliverables." },
        { step: "4. Intensive Execution", detail: "Our team completes the deep clean and conducts a final walkthrough with you." },
      ],
      faqs: [
        { q: "How long does a deep cleaning service take?", a: "Duration depends on property size and condition—typically 4 to 8 hours for residential spaces and 1 to 3 days for post-construction or large commercial facilities." },
        { q: "Do you handle post-construction dust and paint residue?", a: "Yes. Our post-construction teams remove fine dust, grout haze, adhesive marks, and debris to make buildings move-in ready." },
      ],
      safety_note: "",
      image_url: "/images/ecogreen/flyer-team.jpg",
      icon_name: "ShieldCheck",
      meta_title: "Deep Cleaning Services in Monrovia, Liberia | Ecogreen",
      meta_description: "Thorough residential, office, and post-construction deep cleaning services across Monrovia, Liberia.",
      display_order: 2,
    },
    {
      slug: "waste-collection-disposal",
      name: "Integrated Waste Management & Disposal",
      pillar: "Integrated Waste Management",
      short_description:
        "Safe, compliant collection, compactor haulage, and responsible disposal across domestic, municipal, commercial, medical, and hazardous waste streams.",
      overview:
        "As an officially designated collector under the Monrovia City Corporation (MCC) Public-Private Partnership (PPP) Framework for District 7, Zone 1, Ecogreen provides dependable, accountable waste logistics. Our fleet of branded compactor trucks and trained PPE-equipped crews manage domestic, commercial, medical/bio-hazardous, and industrial MAPOX/hazardous waste streams with full traceability.",
      scope: [
        "Domestic & Municipal Waste Management: door-to-door household pickup, neighborhood transfer points, and sanitary landfill disposal",
        "Commercial & Industrial Waste Services: customized containment, high-frequency pickups, and recycling/segregation support",
        "Medical & Bio-Hazardous Waste Management: color-coded puncture-proof containment, manifest-tracked transport, and regulated disposal",
        "MAPOX & Hazardous Waste Handling: specialized containment, hazard-labeled transport, and chain-of-custody disposal for industrial/chemical residues",
        "Scheduled waste bin servicing and route optimization",
        "Transport strictly to MCC-approved disposal sites with monthly compliance reporting",
      ],
      benefits: [
        "MCC-authorized PPP collector accountable for clean, compliant zones",
        "Dedicated Dongfeng compactor waste trucks and uniformed PPE crews",
        "Manifest-tracked chain-of-custody for medical and hazardous streams",
        "Reliable 7-day or custom scheduled collection with transparent reporting",
      ],
      target_customers: [
        "Households, Residential Estates & Municipalities",
        "Corporate Complexes, Hotels, Retail Centers & Markets",
        "Hospitals, Clinics, Diagnostic Labs & Health NGOs",
        "Industrial Plants, Mining, Energy & Workshops",
      ],
      process: [
        { step: "1. Waste Stream Assessment", detail: "We identify your waste categories (general, commercial, medical, or hazardous) and volume." },
        { step: "2. Containment & Routing", detail: "We recommend bin types, segregation color codes, and pickup frequencies." },
        { step: "3. Service Agreement", detail: "Receive a fixed-rate monthly or scheduled collection contract." },
        { step: "4. Tracked Haulage & Disposal", detail: "Scheduled pickup and compliant transport to authorized disposal facilities." },
      ],
      faqs: [
        { q: "Does Ecogreen handle medical and bio-hazardous waste?", a: "Yes. Our trained PPE crews provide point-of-generation segregation guidance, color-coded containment, manifest-tracked secure transport, and regulated disposal for hospitals, clinics, and labs." },
        { q: "What is Ecogreen's role under the MCC PPP Framework?", a: "Ecogreen is officially designated by the Monrovia City Corporation (MCC) as the authorized waste collector for District 7, Zone 1, providing accountable service and reporting." },
      ],
      safety_note:
        "Medical, bio-hazardous, and MAPOX/chemical waste streams are managed strictly under color-coded segregation, full PPE protocols, and manifest-tracked chain-of-custody procedures in compliance with Liberian public health and EPA guidelines.",
      image_url: "/images/ecogreen/ops-truck-medical-center.jpg",
      icon_name: "Truck",
      meta_title: "Waste Collection & Disposal Company in Liberia | Ecogreen",
      meta_description: "MCC-authorized domestic, commercial, medical bio-hazardous, and industrial waste collection and disposal in Monrovia, Liberia.",
      display_order: 3,
    },
    {
      slug: "building-pickup-cleanup",
      name: "Building-Level & Commercial Waste Haulage",
      pillar: "Integrated Waste Management",
      short_description:
        "Dedicated building-level waste collection contracts, commercial plaza clearance, and approved non-hazardous debris removal.",
      overview:
        "Designed for multi-tenant commercial buildings, plazas, markets, and estates, Ecogreen's Building Pick-Up & Cleanup Services streamline sanitation under one unified Building-Level Contract. Instead of fragmented shop-by-shop arrangements, building management gains guaranteed daily clearance, locked pricing, and full accountability.",
      scope: [
        "Unified Building-Level Waste Collection Contracts for multi-tenant plazas and commercial buildings",
        "Daily scheduled property waste pickup (up to 7 days a week)",
        "Collection of unwanted building materials and approved non-hazardous debris",
        "Property clearance and compound cleanup support",
        "Collection and responsible removal of unwanted furniture and equipment",
        "Monthly service and compliance reports to building management",
      ],
      benefits: [
        "Single, predictable lump-sum contract covering all shops and tenants",
        "Locked monthly pricing for multi-year agreements",
        "Dedicated truck routing and bin support for high-density buildings",
        "Cleaner storefronts and healthier commercial environments",
      ],
      target_customers: [
        "Commercial Building Owners & Plaza Management",
        "Shopping Centers & Market Associations",
        "Property Management Companies",
        "Construction & Renovation Contractors",
      ],
      process: [
        { step: "1. Building Audit", detail: "We assess tenant density, daily waste output, and truck access points." },
        { step: "2. Unified Proposal", detail: "We prepare a single building-level contract with fixed monthly terms." },
        { step: "3. Mobilization", detail: "We align collection hours and waste holding areas with building management." },
        { step: "4. Daily Execution & Reporting", detail: "Consistent collection and monthly operational reporting." },
      ],
      faqs: [
        { q: "Why choose a Building-Level Contract instead of individual shop pickups?", a: "A unified contract eliminates illegal dumping between shops, locks in predictable costs for building management, and guarantees daily clearance for the entire property." },
        { q: "Can administrators customize this service scope?", a: "Yes. Every building pickup agreement is tailored to your property's tenant mix, operating hours, and waste volume." },
      ],
      safety_note: "",
      image_url: "/images/ecogreen/ops-truck-crew.jpg",
      icon_name: "PackageCheck",
      meta_title: "Building Pick-Up & Commercial Cleanup Services in Monrovia | Ecogreen",
      meta_description: "Building-level waste collection contracts, commercial debris removal, and property cleanup across Monrovia, Liberia.",
      display_order: 4,
    },
    {
      slug: "facility-cleaning-maintenance",
      name: "Institutional Facility Sanitation & Maintenance",
      pillar: "Environmental Health & Sanitation",
      short_description:
        "Integrated commercial facility upkeep, common-area sanitation, scheduled property inspections, and recurring maintenance supervision.",
      overview:
        "Maintaining institutional and commercial buildings requires consistent operational discipline. Ecogreen's Facility Cleaning & Maintenance division partners with organizations to protect property value, uphold hygiene standards, and keep shared spaces safe, functional, and welcoming every day.",
      scope: [
        "Commercial and institutional facility cleaning",
        "Common area, corridor, stairwell, and exterior compound maintenance",
        "Property sanitation and washroom management",
        "Scheduled facility hygiene inspections and quality audits",
        "On-site building cleaning supervision",
        "Hard floor, tile, and surface care",
        "Recurring facility support contracts (monthly or annual)",
        "Customized multi-location maintenance schedules",
      ],
      benefits: [
        "Single accountable partner for cleanliness and sanitation upkeep",
        "Proactive supervisor inspections and documented service logs",
        "Scalable staffing for multi-site institutions and campuses",
        "Protects building finishes and extends asset longevity",
      ],
      target_customers: [
        "Commercial Buildings & Corporate Campuses",
        "Universities, Schools & Training Institutions",
        "Hospitals & Healthcare Complexes",
        "Hotels, Religious Institutions & Government Facilities",
      ],
      process: [
        { step: "1. Facility Walkthrough", detail: "Our managers evaluate every zone, traffic pattern, and maintenance requirement." },
        { step: "2. Maintenance Schedule", detail: "We design daily, weekly, and monthly sanitation and inspection routines." },
        { step: "3. Team Deployment", detail: "Trained personnel and a dedicated supervisor are assigned to your facility." },
        { step: "4. Continuous QA", detail: "Regular quality reviews ensure standards never slip." },
      ],
      faqs: [
        { q: "Can Ecogreen manage multiple locations under one contract?", a: "Yes. We provide unified multi-location facility maintenance agreements with centralized billing and reporting." },
      ],
      safety_note: "",
      image_url: "/images/ecogreen/flyer-impact.jpg",
      icon_name: "Building2",
      meta_title: "Facility Cleaning & Maintenance Services in Liberia | Ecogreen",
      meta_description: "Comprehensive facility cleaning, common area upkeep, and recurring maintenance contracts in Monrovia and Liberia.",
      display_order: 5,
    },
    {
      slug: "fumigation-pest-control",
      name: "Fumigation & Vector Control (IVM)",
      pillar: "Environmental Health & Sanitation",
      short_description:
        "Integrated Vector and Pest Management (IVM) utilizing environmentally approved, low-toxicity treatments for containers, warehouses, offices, and homes.",
      overview:
        "Ecogreen provides professional Integrated Vector and Pest Management (IVM) and structural/container fumigation services to protect public health, stored goods, and working environments. Our PPE-equipped technicians apply environmentally approved, low-toxicity treatments with strict pre- and post-treatment safety protocols.",
      scope: [
        "Residential and compound pest control",
        "Commercial office, warehouse, and shipping container fumigation",
        "Rodent, mosquito, termite, and crawling/flying pest eradication",
        "Comprehensive property pest risk assessments",
        "Preventive Integrated Vector Management (IVM) programs",
        "Scheduled quarterly or monthly treatment contracts",
        "Clear post-treatment ventilation and re-entry safety guidance",
      ],
      benefits: [
        "Environmentally approved, low-toxicity formulations",
        "Technicians equipped with full PPE, respirators, and calibrated sprayers",
        "Proven capability across shipping containers, warehouses, and institutions",
        "Written treatment protocols and safety re-entry guidelines",
      ],
      target_customers: [
        "Warehouses, Ports & Shipping Container Yards",
        "Food Processing Facilities, Restaurants & Hotels",
        "Residential Compounds & Housing Estates",
        "Schools, Offices & Healthcare Facilities",
      ],
      process: [
        { step: "1. Pest Inspection", detail: "Identify pest species, entry points, breeding zones, and risk severity." },
        { step: "2. Treatment Plan", detail: "Select approved, low-toxicity treatment methods and safety preparation steps." },
        { step: "3. Safe Application", detail: "Trained PPE technicians execute targeted fumigation or vector control." },
        { step: "4. Post-Treatment Guidance", detail: "Provide re-entry timelines and preventive sanitation recommendations." },
      ],
      faqs: [
        { q: "Is your fumigation safe for offices and residential compounds?", a: "Yes. We use environmentally approved, low-toxicity treatments and provide clear preparation and re-entry safety instructions prior to every application." },
        { q: "Do you fumigate shipping containers and industrial warehouses?", a: "Yes. Our technicians routinely perform container and warehouse disinfection and fumigation using calibrated backpack and fogging equipment." },
      ],
      safety_note:
        "All fumigation and vector control treatments are performed by PPE-equipped personnel following regulatory safety standards. Clients receive written pre-treatment preparation and post-treatment re-entry instructions before work commences.",
      image_url: "/images/ecogreen/ops-fumigation-container.jpg",
      icon_name: "Bug",
      meta_title: "Fumigation & Pest Control Services in Liberia | Ecogreen",
      meta_description: "Professional Integrated Vector & Pest Management and container/commercial fumigation in Monrovia, Liberia.",
      display_order: 6,
    },
    {
      slug: "environmental-consultancy",
      name: "Environmental Consultancy & Safeguards",
      pillar: "Environmental Consultancy & Smart Innovation",
      short_description:
        "Technical ESIA studies, Resettlement Action Plans (RAP), waste audits, air quality monitoring, and smart urban sanitation advisory aligned with EPA Liberia standards.",
      overview:
        "Ecogreen's Environmental Consultancy & Safeguards practice supports infrastructure developers, municipalities, donors, industrial operators, and organizations in achieving full regulatory compliance and sustainable operations. We combine EPA Liberia regulatory expertise with modern waste analytics and smart-city sanitation innovation.",
      scope: [
        "Environmental & Social Impact Assessments (ESIA) & Environmental Management Plans (EMPs) compliant with EPA Liberia and international lender standards",
        "Resettlement Action Plans (RAP): socio-economic baselines, asset inventories, valuation frameworks, GRM, and livelihood restoration",
        "Waste Management Surveys & Audits: waste stream characterization, generation modeling, and route optimization feasibility",
        "Air Quality Monitoring & Control Measures: ambient PM2.5/PM10 and gaseous emissions testing and dust mitigation",
        "Smart Cities & Tech-Enabled Solutions: GPS fleet tracking, route optimization, smart bin sensors, and digital sanitation dashboards",
        "Sustainable cleaning strategies, waste segregation policies, and staff environmental awareness",
      ],
      benefits: [
        "Compliant with EPA Liberia and international donor safeguard frameworks",
        "Actionable, data-driven environmental audits and operational roadmaps",
        "Bridges technical consultancy with real-world Liberian waste logistics experience",
        "Supports modern digital monitoring and smart municipal sanitation",
      ],
      target_customers: [
        "Infrastructure Developers & Construction Firms",
        "Mining, Energy & Industrial Operators",
        "Multilateral Donors, INGOs & Public Agencies",
        "Municipalities, Universities & City Corporations",
      ],
      process: [
        { step: "1. Terms of Reference Review", detail: "We review your project scope, EPA requirements, and lender safeguard criteria." },
        { step: "2. Baseline Fieldwork", detail: "Conduct site surveys, stakeholder consultations, waste audits, or air sampling." },
        { step: "3. Technical Reporting", detail: "Deliver structured ESIA, RAP, EMP, or audit documentation." },
        { step: "4. Implementation Support", detail: "Assist with ongoing environmental monitoring, compliance, and staff training." },
      ],
      faqs: [
        { q: "Are your ESIA and RAP deliverables aligned with EPA Liberia standards?", a: "Yes. Our technical studies and Environmental Management Plans are structured to meet EPA Liberia permitting requirements and international lender safeguard frameworks." },
        { q: "Do you advise on smart waste management systems?", a: "Yes. Under our Sustainable Innovation pillar, we advise city corporations and large developments on GPS fleet tracking, route optimization, and digital sanitation reporting." },
      ],
      safety_note: "",
      image_url: "/images/ecogreen/ops-hazardous-waste.jpg",
      icon_name: "Leaf",
      meta_title: "Environmental Consultancy, ESIA & Waste Audits in Liberia | Ecogreen",
      meta_description: "EPA-aligned ESIA, RAP, waste management audits, air quality monitoring, and smart sanitation consultancy in Liberia.",
      display_order: 7,
    },
  ];

  const insertService = db.prepare(`
    INSERT OR IGNORE INTO services (
      slug, name, pillar, short_description, overview, scope_json, benefits_json,
      target_customers_json, process_json, faqs_json, safety_note, image_url,
      icon_name, meta_title, meta_description, display_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const s of services) {
    insertService.run(
      s.slug, s.name, s.pillar, s.short_description, s.overview,
      JSON.stringify(s.scope), JSON.stringify(s.benefits),
      JSON.stringify(s.target_customers), JSON.stringify(s.process),
      JSON.stringify(s.faqs), s.safety_note, s.image_url, s.icon_name,
      s.meta_title, s.meta_description, s.display_order
    );
  }

  // 6. Twelve Industries We Serve
  const industries = [
    ["corporate-offices", "Corporate Offices", "Daily janitorial care, boardroom hygiene, and scheduled commercial waste collection for productive workspaces.", "Janitorial, Deep Cleaning & Office Waste", "Briefcase", 1],
    ["government-institutions", "Government Institutions", "Dependable facility sanitation, public-space hygiene, and regulatory environmental support for ministries and agencies.", "Facility Maintenance & Municipal Sanitation", "Landmark", 2],
    ["ngos-international-organizations", "NGOs & International Organizations", "Compliant office cleaning, compound pest control, and donor-aligned ESIA/RAP environmental safeguards.", "Janitorial, Fumigation & ESIA/RAP Consultancy", "Globe", 3],
    ["hospitals-healthcare", "Hospitals & Healthcare Facilities", "Strict infection-control sanitation and manifest-tracked medical and bio-hazardous waste collection and disposal.", "Medical Waste Management & Clinical Sanitation", "HeartPulse", 4],
    ["schools-universities", "Schools & Universities", "Safe, low-toxicity campus cleaning, restroom hygiene, and environmental awareness programs for learning spaces.", "Campus Janitorial, Waste & Pest Control", "GraduationCap", 5],
    ["hotels-hospitality", "Hotels & Hospitality Businesses", "Discreet deep cleaning, kitchen degreasing, pest prevention, and reliable high-frequency waste pickup.", "Deep Cleaning, IVM Pest Control & Waste", "Hotel", 6],
    ["residential-properties", "Residential Properties", "Door-to-door household waste pickup, residential deep cleaning, and safe compound pest management.", "Domestic Waste, Deep Cleaning & Pest Control", "Home", 7],
    ["shopping-centers", "Shopping Centers", "High-traffic floor care, washroom attendants, and unified building-level waste collection.", "Building Pick-Up & Common Area Care", "ShoppingBag", 8],
    ["commercial-buildings", "Commercial Buildings", "Single-contract building-level waste collection, lobby maintenance, and recurring facility supervision.", "Building-Level Contracts & Facility Maintenance", "Building2", 9],
    ["construction-companies", "Construction Companies", "Post-construction deep cleaning, approved debris clearance, ESIA studies, and dust/air quality monitoring.", "Post-Build Cleanup, Debris & ESIA/Air Quality", "HardHat", 10],
    ["religious-institutions", "Religious Institutions", "Respectful, thorough sanitation for worship halls, fellowship facilities, and surrounding grounds.", "Facility Cleaning & Scheduled Waste Pickup", "Users", 11],
    ["industrial-facilities", "Industrial Facilities", "Heavy-duty industrial waste haulage, MAPOX/hazardous residue handling, container fumigation, and air monitoring.", "Industrial & MAPOX Waste, Fumigation & Audits", "Factory", 12],
  ];
  const insertIndustry = db.prepare(
    "INSERT OR IGNORE INTO industries (slug, name, description, service_focus, icon_name, display_order) VALUES (?, ?, ?, ?, ?, ?)"
  );
  for (const ind of industries) insertIndustry.run(ind[0], ind[1], ind[2], ind[3], ind[4], ind[5]);

  // 7. Verified Operational Showcase (strictly grounded in uploaded Ecogreen official assets — no fabricated contracts)
  const projects = [
    {
      slug: "mcc-district-7-zone-1-ppp-operations",
      title: "MCC District 7, Zone 1 PPP Waste Collection Operations",
      service_category: "Waste Collection & Disposal",
      location: "District 7, Zone 1 — Monrovia, Liberia",
      completion_date: "Ongoing",
      summary:
        "Officially designated under the Monrovia City Corporation (MCC) Public-Private Partnership (PPP) Framework to deliver regular, accountable waste collection across District 7, Zone 1.",
      description:
        "Under the MCC Public-Private Partnership Framework, Ecogreen operates dedicated Dongfeng compactor waste trucks and uniformed sanitation crews serving commercial buildings and communities in District 7, Zone 1. All collected waste is transported strictly to MCC-approved disposal sites with documented accountability.",
      cover_image: "/images/ecogreen/ops-truck-medical-center.jpg",
    },
    {
      slug: "ecogreen-afl-environmental-partnership",
      title: "ECO-GREEN x Armed Forces of Liberia (AFL) Partnership",
      service_category: "Environmental & Community Sanitation",
      location: "Monrovia, Liberia",
      completion_date: "Active Partnership",
      summary:
        "Partnering with the Armed Forces of Liberia (AFL) to advance cleaner, greener, and healthier environments across Liberia.",
      description:
        "Through our documented partnership with the Armed Forces of Liberia (ECO-GREEN x AFL), Ecogreen collaborates on disciplined sanitation, community cleanliness initiatives, and environmental stewardship to build a cleaner, healthier nation.",
      cover_image: "/images/ecogreen/flyer-afl-partner.jpg",
    },
    {
      slug: "commercial-container-fumigation-vector-control",
      title: "Commercial Shipping Container Fumigation & Disinfection",
      service_category: "Fumigation & Pest Control",
      location: "Monrovia Commercial & Port Corridor",
      completion_date: "Verified Field Operation",
      summary:
        "Targeted container disinfection and Integrated Vector Management (IVM) carried out by PPE-equipped Ecogreen technicians.",
      description:
        "Ecogreen's trained pest management personnel execute calibrated spraying, structural fumigation, and vector control for shipping containers and commercial yards using full protective equipment and approved low-toxicity formulations.",
      cover_image: "/images/ecogreen/ops-fumigation-container.jpg",
    },
    {
      slug: "bio-hazardous-and-hazardous-waste-handling",
      title: "Medical Bio-Hazardous & Industrial Hazardous Waste Handling",
      service_category: "Waste Collection & Disposal",
      location: "Greater Monrovia, Liberia",
      completion_date: "Verified Field Operation",
      summary:
        "Segregated red-bag medical waste collection and specialized industrial drum waste handling executed under strict PPE and chain-of-custody protocols.",
      description:
        "Our specialized hazardous and medical waste teams operate in full protective suits, respirators, chemical-resistant gloves, and safety boots to safely contain, transport, and dispose of bio-hazardous medical streams and industrial chemical drums.",
      cover_image: "/images/ecogreen/ops-medical-waste.jpg",
    },
  ];
  const insertProject = db.prepare(`
    INSERT OR IGNORE INTO projects (slug, title, service_category, location, completion_date, summary, description, cover_image, is_verified, is_published)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
  `);
  for (const p of projects) {
    insertProject.run(p.slug, p.title, p.service_category, p.location, p.completion_date, p.summary, p.description, p.cover_image);
  }

  // 8. FAQs (Section 9.13)
  const faqs = [
    ["What cleaning and environmental services does Ecogreen provide?", "Ecogreen provides seven core service lines across four operational pillars: Janitorial & Office Cleaning, Deep Cleaning, Waste Collection & Disposal (including domestic, commercial, medical bio-hazardous, and MAPOX/hazardous streams), Building Pick-Up & Cleanup, Facility Cleaning & Maintenance, Fumigation & Pest Control, and Environmental Consultancy (ESIA, RAP, Waste Audits, Air Quality Monitoring, and Smart Sanitation).", "Services", 1],
    ["Do you offer both residential and commercial cleaning?", "Yes. We serve households and residential estates as well as corporate offices, commercial buildings, hospitals, schools, NGOs, government institutions, and industrial facilities.", "Services", 2],
    ["Can businesses and institutions request recurring cleaning or waste contracts?", "Yes. We offer daily, weekly, biweekly, monthly, and multi-year corporate and building-level service agreements with locked pricing, dedicated personnel, and routine quality supervision.", "Contracts", 3],
    ["How do I request a quotation?", "Click 'Request a Quote' anywhere on our website to submit your property details, preferred service, and schedule. You will immediately receive a unique reference number, and our team will follow up to arrange a site assessment and formal proposal.", "Quotations", 4],
    ["Do you provide scheduled waste collection services?", "Yes. Ecogreen operates branded compactor trucks for scheduled domestic, commercial, building-level, and institutional waste collection, and is officially designated under the MCC PPP Framework for District 7, Zone 1.", "Waste Management", 5],
    ["Can I schedule a property or site assessment?", "Yes. After you submit a quotation or corporate inquiry, our operations team schedules an on-site assessment to accurately evaluate your facility before issuing a formal quotation.", "Process", 6],
    ["What areas do you serve?", "Our headquarters is located at Crown Prince Plaza, Congo Town, Monrovia. We operate across Greater Monrovia and extend services to institutions, projects, and industrial sites across Liberia.", "Coverage", 7],
    ["How can I contact Ecogreen?", "You can reach us Monday through Friday, 8:00 AM – 5:00 PM via our Contact page, by phone or WhatsApp at +231 888 603603 / +231 776 603603, or by email at ecogreenlr@gmail.com.", "Contact", 8],
  ];
  const insertFaq = db.prepare("INSERT OR IGNORE INTO faqs (question, answer, category, display_order) VALUES (?, ?, ?, ?)");
  for (const f of faqs) insertFaq.run(f[0], f[1], f[2], f[3]);

  // 9. Article Categories (News & Insights CMS ready for management publishing)
  const categories = [
    ["cleaning-tips", "Cleaning Tips"],
    ["environmental-awareness", "Environmental Awareness"],
    ["company-announcements", "Company Announcements"],
    ["community-activities", "Community Activities"],
    ["waste-management-education", "Waste Management Education"],
    ["facility-maintenance", "Facility Maintenance Advice"],
  ];
  const insertCat = db.prepare("INSERT OR IGNORE INTO article_categories (slug, name) VALUES (?, ?)");
  for (const c of categories) insertCat.run(c[0], c[1]);

  const envCat = db.prepare("SELECT id FROM article_categories WHERE slug = 'waste-management-education'").get() as { id: number };
  const annCat = db.prepare("SELECT id FROM article_categories WHERE slug = 'company-announcements'").get() as { id: number };

  db.prepare(`
    INSERT OR IGNORE INTO articles (slug, title, category_id, excerpt, content, featured_image, author_name, meta_description, is_published, published_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now'))
  `).run(
    "understanding-building-level-waste-contracts-monrovia",
    "Why Building-Level Waste Collection Contracts Create Cleaner Commercial Plazas in Monrovia",
    envCat.id,
    "How unified building-level waste agreements eliminate uncollected refuse, lock in predictable costs, and align commercial plazas with Monrovia City Corporation (MCC) standards.",
    "Commercial buildings and multi-tenant plazas in Central Monrovia generate substantial daily waste. When individual shops rely on informal or fragmented collectors, refuse piles up in corridors and sidewalks, creating health hazards and regulatory risks.\n\nUnder the Monrovia City Corporation (MCC) Public-Private Partnership (PPP) Framework, designated authorized collectors like Ecogreen work directly with building management to establish a single Building-Level Contract covering every tenant.\n\nKey benefits include:\n1. Predictable lump-sum monthly fees with locked pricing over multi-year terms.\n2. Guaranteed daily collection, 7 days a week, using dedicated compactor trucks.\n3. Transport strictly to MCC-approved disposal sites with monthly accountability reporting.\n\nTo schedule a waste assessment for your commercial building or plaza, request a corporate proposal through our website.",
    "/images/ecogreen/ops-truck-crew.jpg",
    "Ecogreen Operations Team",
    "Learn how unified building-level waste collection contracts help commercial plazas in Monrovia stay clean and MCC-compliant."
  );

  db.prepare(`
    INSERT OR IGNORE INTO articles (slug, title, category_id, excerpt, content, featured_image, author_name, meta_description, is_published, published_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now'))
  `).run(
    "medical-bio-hazardous-waste-segregation-guide-liberia",
    "Essential Standards for Safe Medical & Bio-Hazardous Waste Segregation in Healthcare Facilities",
    annCat.id,
    "A practical overview of point-of-generation segregation, color-coded containment, PPE protection, and manifest-tracked disposal for clinics and hospitals.",
    "Proper medical waste handling protects healthcare workers, patients, waste crews, and surrounding communities from preventable infection risks.\n\nEcogreen's Medical & Bio-Hazardous Waste Management protocol focuses on four critical pillars:\n1. Point-of-Generation Segregation: Separating infectious, sharps, and general non-hazardous waste immediately at the source.\n2. Color-Coded Containment: Utilizing heavy-duty red bio-hazard bags and puncture-proof sharps containers.\n3. Full PPE & Safe Transport: Trained personnel equipped with protective suits, masks, heavy gloves, and boots.\n4. Manifest-Tracked Disposal: Documenting every collection from facility pickup to regulated treatment or disposal.\n\nHealthcare administrators across Liberia can contact Ecogreen to schedule a confidential waste audit.",
    "/images/ecogreen/ops-medical-waste.jpg",
    "Ecogreen Environmental Health Unit",
    "Best practices for safe medical and bio-hazardous waste segregation and disposal in Liberian hospitals and clinics."
  );

  // 10. Media Library pre-indexed with all 13 verified Ecogreen assets
  const mediaFiles = [
    ["Ecogreen Compactor Truck at Medical Center", "ops-truck-medical-center.jpg", "/images/ecogreen/ops-truck-medical-center.jpg", "image/jpeg", "Fleet & Waste", "Ecogreen Dongfeng compactor waste truck parked outside Mercy International Medical Center"],
    ["Ecogreen Compactor Truck & Crew", "ops-truck-crew.jpg", "/images/ecogreen/ops-truck-crew.jpg", "image/jpeg", "Fleet & Waste", "Front view of Ecogreen compactor waste collection truck with field crew in safety boots"],
    ["Shipping Container Fumigation Operation", "ops-fumigation-container.jpg", "/images/ecogreen/ops-fumigation-container.jpg", "image/jpeg", "Fumigation", "Ecogreen technician in PPE fumigating a Maersk shipping container"],
    ["Outdoor Container Yard Vector Control", "ops-fumigation-yard.jpg", "/images/ecogreen/ops-fumigation-yard.jpg", "image/jpeg", "Fumigation", "Ecogreen pest control technician spraying commercial container yard"],
    ["Medical & Bio-Hazardous Waste Crew", "ops-medical-waste.jpg", "/images/ecogreen/ops-medical-waste.jpg", "image/jpeg", "Medical Waste", "Two Ecogreen technicians in yellow PPE suits managing red bio-hazardous waste bags"],
    ["Industrial & Hazardous Drum Handling", "ops-hazardous-waste.jpg", "/images/ecogreen/ops-hazardous-waste.jpg", "image/jpeg", "Hazardous Waste", "Ecogreen specialist in protective gear inspecting industrial chemical waste drums"],
    ["ECO-GREEN x AFL Partnership Graphic", "flyer-afl-partner.jpg", "/images/ecogreen/flyer-afl-partner.jpg", "image/jpeg", "Partnerships", "ECO-GREEN partnering with the Armed Forces of Liberia"],
    ["Ecogreen Listing of Products & Services", "flyer-services.jpg", "/images/ecogreen/flyer-services.jpg", "image/jpeg", "Brand Flyers", "Ecogreen services overview promotional graphic"],
    ["Ecogreen Trained & Supervised Staff", "flyer-team.jpg", "/images/ecogreen/flyer-team.jpg", "image/jpeg", "Brand Flyers", "Ecogreen trained and supervised staff operational flyer"],
    ["Our Work, Our Impact, Our Future", "flyer-impact.jpg", "/images/ecogreen/flyer-impact.jpg", "image/jpeg", "Brand Flyers", "Ecogreen transparency, accountability, and traceability graphic"],
    ["Ecogreen Company Introduction Graphic", "flyer-company.jpg", "/images/ecogreen/flyer-company.jpg", "image/jpeg", "Brand Flyers", "Ecogreen Liberian-owned cleaning and facility management truck graphic"],
    ["Ecogreen Brand Banner", "brand-banner.jpg", "/images/ecogreen/brand-banner.jpg", "image/jpeg", "Brand Flyers", "Ecogreen Environment and Waste Solutions corporate banner"],
  ];
  const insertMedia = db.prepare(
    "INSERT OR IGNORE INTO media_files (title, file_name, file_path, mime_type, category, alt_text, is_verified_ecogreen) VALUES (?, ?, ?, ?, ?, ?, 1)"
  );
  for (const m of mediaFiles) insertMedia.run(m[0], m[1], m[2], m[3], m[4], m[5]);

  // 11. Notification Templates
  const templates = [
    ["inquiry_received", "Quotation Request Received", "Email", "Ecogreen Inquiry Received — {{reference_number}}", "Dear {{full_name}}, thank you for contacting Ecogreen. Your service inquiry ({{reference_number}}) for {{service_name}} has been received. Our team will review your request and follow up to schedule an assessment."],
    ["quotation_sent", "Formal Quotation Issued", "Email", "Ecogreen Quotation {{quotation_number}}", "Dear {{customer_name}}, please find your formal quotation {{quotation_number}} from ECO-GREEN Environmental & Waste Solutions Inc."],
    ["appointment_scheduled", "Site Assessment / Service Scheduled", "Email", "Ecogreen Appointment Confirmation — {{scheduled_date}}", "Dear {{customer_name}}, your {{appointment_type}} at {{location}} is scheduled for {{scheduled_date}}."],
    ["job_application_received", "Job Application Received", "Email", "Ecogreen Careers — Application Received", "Dear {{full_name}}, thank you for applying for {{position_title}} at Ecogreen. Our Recruitment team will review your application."],
  ];
  const insertTpl = db.prepare(
    "INSERT OR IGNORE INTO notification_templates (code, name, channel, subject, body_template) VALUES (?, ?, ?, ?, ?)"
  );
  for (const t of templates) insertTpl.run(t[0], t[1], t[2], t[3], t[4]);

  ensureOfficeWorkflowRoles(db);
  seeded = true;
}
