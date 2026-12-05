# ECO-GREEN Environmental & Waste Solutions Inc. — Corporate Website & Business Platform

A full-stack corporate website, customer acquisition system, CRM, quotation & PDF generator, customer portal, and administration dashboard built for **Ecogreen** (Monrovia, Liberia).

## Key Features

- **Public Corporate Website**: Homepage (14 editorial sections), About Us, 7 Dedicated SEO Service Pages (unified with Ecogreen's 4-Pillar Operational Catalog), Corporate & Institutional Contracts, Industries We Serve (12 sectors), Sustainability, Verified Projects Portfolio, News & Insights, Careers & Recruitment, Contact Us, Privacy Policy, and Terms of Service.
- **Customer Acquisition & CRM**: Online quotation request & file upload system generating unique reference numbers (`ECO-YYYY-XXXX`), 12-stage CRM pipeline, staff assignment, CSV export, and customer conversion.
- **Branded PDF Quotation Generator**: Line-item quotation builder supporting USD and LRD currencies, discounts, tax, revision history, and instant `pdf-lib` PDF downloads.
- **Administration Dashboard (`/admin`)**: Real-time database analytics, CMS for services/projects/testimonials/news/careers, Media Library, Company Settings & feature flags, 7-role RBAC, notification delivery logs, and audit logs.
- **Customer Portal (`/portal`)**: Feature-flagged client portal for tracking requests, viewing/accepting quotations, downloading PDFs, managing multiple properties, and submitting feedback.

## Local Quick Start

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`. The relational SQLite database (`data/ecogreen.db`) initializes and seeds verified Ecogreen data automatically on first request.

### Initial Accounts
- **Super Administrator**: `admin@ecogreenliberia.com` / `Ecogreen@2026!`
- **Client Portal**: `client@ecogreenliberia.com` / `Client@2026!`

> Change default passwords immediately before production deployment.

## Production Deployment & Environment Variables

Copy `.env.example` to `.env.local` and configure:
- `NEXT_PUBLIC_SITE_URL` — Your live domain (e.g., `https://ecogreenliberia.com`)
- `JWT_SECRET` — Strong 32+ character signing secret
- `NEXT_PUBLIC_SUPABASE_URL` / `DATABASE_URL` — Optional PostgreSQL/Supabase credentials (schema provided in `supabase/migrations/001_ecogreen_schema.sql`)
- `RESEND_API_KEY` — Optional transactional email provider key
- `WHATSAPP_API_TOKEN` — Optional WhatsApp Business Cloud API credentials

## Administrator User Guide

1. Sign in at `/login` using your staff account.
2. **Company Settings**: Update telephone numbers, WhatsApp Business number, emails, Google Maps embed URL, and toggle feature flags (`customer_portal_enabled`, `show_testimonials`, `show_projects`).
3. **CRM & Inquiries**: Filter incoming requests, update statuses across all 12 stages, export CSVs, convert inquiries to customers, or click **Quote** to prefill a formal quotation.
4. **Quotations & PDF**: Add line items, pick USD or LRD, issue the quotation, and download the branded PDF.
5. **Testimonials**: Public testimonials remain hidden until management adds genuine testimonials and enables `show_testimonials` in Company Settings.
