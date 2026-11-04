# Aroma House — Premium Modern Coffee House & CMS

A luxury, editorial coffee house web application combining glassmorphism aesthetics, a dynamic splash hero, an interactive 360-degree cylindrical 3D product carousel, and a full-featured content management and order administration system designed for seamless deployment on both Vercel and Hostinger.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The following architectural decisions incorporate your direct preferences and ensure zero deployment issues on Vercel and Hostinger:

- **Confirmed Hero Direction**: Editorial luxury featuring a dynamic coffee splash cup, floating roasted coffee beans, warm steam atmosphere, and typographic flair inspired by your reference attachment.
- **Confirmed 3D Carousel Architecture**: Full 360-degree cylindrical turntable (`perspective` & `transform-style: preserve-3d`) with floating glass cups, smooth touch/mouse drag inertia, auto-rotation with hover pause, and interactive quick-order modal.
- **Deployment Compatibility (Hostinger & Vercel)**: Built as a resilient, high-performance Vite + React SPA with an isomorphic client-side persistence store (pre-seeded with rich artisanal coffee catalog, categories, CMS content, and order history). This guarantees `npm run build` generates pure static bundle files deployable instantly to Vercel (with SPA rewrite support) and Hostinger (standard web hosting / VPS) without native server dependency locks or broken database connection strings.

---

## 1. Overview & Core Concept

- **What It Does**: Aroma House is an immersive digital flagship for an artisanal coffee house. Customers explore single-origin roasts and espresso concoctions via an interactive 360° cylindrical 3D carousel, customize beverage orders, and complete demo checkouts. Staff and store owners access a protected `/admin` portal to edit menu items, update prices, manage order statuses, modify hero copy, and export/import catalog backups.
- **Target Audience**: Specialty coffee connoisseurs, café patrons, and café management seeking a seamless online storefront and management console.
- **Key Value**: Delivers the tactile warmth of a luxury coffee house through bespoke motion, editorial typography, and an admin system that works out of the box without complex server setup.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Discovery & Exploration**:
   - Customer arrives at an editorial hero with slow-floating coffee beans, glowing steam particles, and a dynamic splash coffee cup.
   - Interactive mouse-following spotlight warms the espresso background.
   - One-click jump to the 360° cylindrical product turntable or full categorized menu.
2. **3D Product Carousel & Quick View**:
   - Products revolve in 3D circular space around a central focal point.
   - Users can drag, swipe, or click next/previous to rotate the turntable.
   - Clicking any beverage opens a glassmorphic modal with origin notes, tasting profile, ingredients, temperature/size selector, and "Add to Bag".
3. **Cart & Demo Checkout**:
   - Floating cart trigger with live badge counter opens a slide-over glass drawer.
   - Real-time subtotal calculation, quantity adjustment, and customer checkout modal (name, phone, delivery address, special brewing instructions).
   - Instant order confirmation with generated order tracking ID saved directly to the database.
4. **Admin Management (`/admin`)**:
   - Secure login screen with role validation and session persistence.
   - Real-time dashboard KPI metrics (revenue, active products, categories, orders).
   - **Product CRUD**: Add, edit, delete, mark featured/available, update pricing, tags, and image URLs.
   - **Category CRUD**: Organize roasts, hot coffees, cold brews, and bakery treats.
   - **Order Processing**: Transition orders from *Pending* $\to$ *Confirmed* $\to$ *Preparing* $\to$ *Completed*.
   - **Live CMS Editor**: Modify hero heading, subtext, about stories, testimonials, and opening hours with instant reflection on the storefront.
   - **Data Backup & Restore**: One-click JSON backup download and catalog reset.

### Visual Identity & Theme

- **Palette**:
  - Espresso Black Canvas: `#180D09` / `#24150F` (60% dominant neutral field)
  - Dark Roast Surfaces: `#2E1C15` / `#38251D` with subtle hairline border `rgba(214, 166, 106, 0.15)`
  - Mocha & Warm Beige: `#76513C` and `#D9C5AE` for body copy and editorial captions
  - Accent / Golden Amber: `#D6A66A` (10% intentional action budget for CTAs, active indicators, and glowing highlights)
  - Glass Panels: `backdrop-blur-md bg-stone-950/40 border border-amber-200/10`
- **Typography**:
  - Display / Headings: `Playfair Display` or `Fraunces` (high-contrast editorial serif)
  - Body & UI Controls: `Plus Jakarta Sans` (refined geometric sans for crisp legibility)
  - Tabular Figures & Numbers: `font-mono tabular-nums` for prices, timestamps, and order IDs
- **Motion & Micro-Interactions**:
  - 3D cylindrical turntable rotation powered by CSS 3D transforms (`rotateY`, `translateZ`) and spring physics
  - Subtle mouse-following radial amber spotlight on hero canvas
  - 3D card tilt on hover with smooth return
  - Animated steam/smoke drift in the hero background

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: 360-Degree Cylindrical 3D Turntable Engine**
  - *Chosen Approach*: Pure CSS 3D matrix math (`perspective: 1200px`, `transform-style: preserve-3d`) combined with React touch/drag listeners and requestAnimationFrame interpolation.
  - *Why*: Ultra-smooth 60fps performance on all devices (mobile, tablet, desktop) without heavy 10MB WebGL/Three.js bundle overhead that slows initial load time.
- **Decision 2: Dual-Layer Resilient Storage (Vercel & Hostinger Ready)**
  - *Chosen Approach*: Unified storage service layer with localStorage/IndexedDB persistence and pre-seeded production data, plus JSON export/import and optional Supabase adapter hooks.
  - *Why*: Eliminates deployment failures caused by missing server databases or unsupported Node binary bindings on shared hosting like Hostinger, while allowing complete operational CRUD in any browser.
- **Decision 3: Zero-Pill Typography & Anti-Slop Discipline**
  - *Chosen Approach*: Follow strict typography rules: unboxed metadata separated by `·`, natural editorial section headings, and focused three-zone top bar.

---

## 4. Technical Architecture & Data Strategy

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                             AROMA HOUSE CLIENT                              │
├─────────────────────────────────────────────────────────────────────────────┤
│  Top Navigation (Brand Wordmark · Nav Links · Cart Counter · Order CTA)      │
├─────────────────────────────────────────────────────────────────────────────┤
│  [Hero Section: Dynamic Splash Cup + Steam Animation + Mouse Spotlight]     │
├─────────────────────────────────────────────────────────────────────────────┤
│  [360° Cylindrical 3D Turntable Carousel (Drag / Auto-rotate / Quick View)] │
├─────────────────────────────────────────────────────────────────────────────┤
│  [About Craftsmanship]  ───  [Why Choose Us (4 Cards)]  ───  [Experience]   │
├─────────────────────────────────────────────────────────────────────────────┤
│  [Full Filterable Menu Grid (Hot, Cold, Signature, Bakery, Tea)]            │
├─────────────────────────────────────────────────────────────────────────────┤
│  [Customer Testimonials Slider] ──── [Newsletter] ──── [Footer]             │
├─────────────────────────────────────────────────────────────────────────────┤
│                             OVERLAY MODULES                                 │
│  - Slide-Over Cart Drawer          - Product Quick Detail Modal             │
│  - One-Step Order Checkout Modal   - Global Toast Notifications             │
└──────────────────────┬──────────────────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    PROTECTED ADMIN CONSOLE (/admin)                         │
├─────────────────────────────────────────────────────────────────────────────┤
│  - Session Authentication & RBAC Check                                      │
│  - Summary Dashboard (Orders, Revenue, Inventory status)                    │
│  - Product Manager (Create, Edit, Delete, Toggle Featured, Pricing)        │
│  - Category Manager (Ordering, Slug, Icons)                                 │
│  - Order Manager (Status Kanban: Pending ➔ Confirmed ➔ Preparing ➔ Done)   │
│  - CMS Live Editor (Hero texts, About story, Contact details)               │
│  - Backup & Migration (Export JSON / Restore)                               │
└──────────────────────┬──────────────────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                   DATA PERSISTENCE & ADAPTER LAYER                          │
├─────────────────────────────────────────────────────────────────────────────┤
│  - Storage Engine: Pre-seeded Artisanal Catalog & Config                    │
│  - Synchronous LocalStorage/IndexedDB with auto-sync and event triggers    │
│  - Extensible hooks for Supabase/REST API environment variables             │
│  - Zero backend dependencies: 100% Hostinger & Vercel compatible            │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Data Schema Entities

1. **Products**: `id`, `name`, `slug`, `category`, `description`, `price`, `imageUrl`, `roastLevel`, `origin`, `ingredients`, `isFeatured`, `isAvailable`, `displayOrder`.
2. **Categories**: `id`, `name`, `slug`, `displayOrder`, `isActive`.
3. **Orders**: `id`, `customerName`, `customerEmail`, `customerPhone`, `address`, `items`, `totalAmount`, `status` (`pending`, `confirmed`, `preparing`, `completed`, `cancelled`), `createdAt`.
4. **SiteContent**: `heroTitle`, `heroSubtitle`, `aboutTitle`, `aboutText`, `contactEmail`, `contactPhone`, `address`, `hours`, `socialLinks`.
5. **Testimonials**: `id`, `author`, `role`, `rating`, `comment`, `avatarUrl`.

---

## 5. Deployment Verification Plan

1. **Build Validation**: Verify clean `npm run build` producing optimized static output in `dist/`.
2. **Vercel Readiness**: Ensure SPA client-side routing handles direct access to `/admin` and `/menu` via `vercel.json` rewrites and clean fallback routing.
3. **Hostinger Readiness**: Ensure relative asset paths, zero hardcoded server ports, and self-contained runtime data.
4. **Cross-Device Responsive Testing**: Test 360° carousel on mobile touch swipe, tablet, and 1440px desktop screens.
