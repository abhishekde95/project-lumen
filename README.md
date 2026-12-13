# Project Lumen · Postpartum Health & Recovery Tracker PWA

A fast, mobile-first **postpartum blood pressure, BP medication, hydration, walk, sleep, and recovery checkup tracker** built as an installable Progressive Web App (PWA), designed for calm 1-handed logging and effortless OB-GYN checkup visits.

<p align="center">
  <img src="./docs/lumen-demo.gif" alt="Project Lumen mobile walkthrough showing Today dashboard, Blood Pressure logging, Labetalol/Nifedipine/Ibuprofen meds, Water, Walks, Sleep, Postpartum Vitals, Trends charts, OB-GYN Checkup Report, and Dark/Light theme switching" width="380" />
</p>

> **Medical Note:** Blood pressure bands (`≥140/90` high, `≥160/110` severe), postpartum fever threshold (`≥100.4°F / 38.0°C`), and warning symptom chips are informational tracking aids only and never replace guidance from your OB-GYN or care team.

---

## Pages & Features

### 1. Today (`/`) — Live Recovery Dashboard & 1-Tap Logging
- **Postpartum Day Counter & Safety Banner:** Automatically tracks `Day X Postpartum` from your delivery date and surfaces an informational alert banner if a high/severe BP reading, fever, heavy bleeding with clots, or preeclampsia warning symptom is logged.
- **At-a-Glance Status Header:** Latest Blood Pressure (with pulse & category badge), BP Meds taken today vs. schedule, Water & Walk progress bars, and active Sleep/Walk timer or latest vitals.
- **1-Tap Quick Actions:**
  - **Blood Pressure:** Numeric Systolic / Diastolic / Pulse entry with live category preview, arm/posture toggle, and an optional **5-minute seated rest timer**.
  - **BP Medications & Daily Meds:** Pre-configured with **Labetalol 200 mg**, **Nifedipine XL 30 mg**, **Ibuprofen 600 mg**, and **Prenatal + Iron** (toggleable & customizable in Settings), plus 1-tap dose buttons and a Custom/PRN drawer.
  - **Water Intake:** 1-tap `oz` or `ml` presets (`8/12/16/24 oz` or `250/350/500/750 ml`) + custom drawer.
  - **Walks & Sleep:** Live Start/Stop timers (with Cancel safety), quick walk presets (`10m / 15m / 20m / 30m`), and sleep quality tags (`Restful`, `Broken`, `Nap`).
  - **Postpartum Vitals (First-Class Cards):**
    - **Pain Level (0–10)** with optional site tags (`Incision`, `Cramping`, `Perineal`, `Headache`, `Back / Shoulders`, `Breast`)
    - **Bleeding / Lochia** (`Spotting`, `Light`, `Moderate`, `Heavy` + `Clots` toggle)
    - **Body Temperature** (`°F` / `°C`)
    - **Weight** (`lbs` / `kg`)
    - **Mood Check-In (1–5)** with optional context tags (`Calm`, `Anxious`, `Tearful`, `Overwhelmed`, `Supported`, `Rested`)
  - **Symptoms & Notes:** 1-tap preeclampsia warning symptom chips (`Headache`, `Vision changes`, `Swelling`, `Shortness of breath`, `Upper belly pain`), recovery check-in chips, and free-text notes.
  - **Unified `+ Manual` Backdating & Inline Timeline Editing:** Backdate, edit, or delete any entry.

### 2. Trends (`/trends`) — Charts & Pattern Spotting
Visualize any rolling window (**7d**, **14d**, **30d**, or custom **1–90 days**):
- **Blood Pressure Trend:** Individual readings or daily averages with dashed `140/90` reference lines and optional Pulse overlay.
- **BP Medication Adherence:** Daily doses taken vs. scheduled target.
- **Water Intake & Daily Walks:** Daily bar charts with goal lines (walks toggleable between Minutes and Miles/Km).
- **Sleep Hours (Night vs. Day Naps):** Midnight-safe stacked bar chart with sleep target line.
- **Recovery Vitals:** Switchable trend charts for **Pain**, **Mood**, **Peak Temp** (with fever reference line), and **Weight**.
- **24-Hour Recovery Rhythm:** Day-by-day strip plotting sleep blocks, walk blocks, color-coded BP checks, and BP med timing.

### 3. OB-GYN Checkup Report (`/report`)
- Clean visit-ready summary for `7d`, `14d`, `30d`, or `All History`:
  - Average & Min/Max BP, counts of `≥140/90` and `≥160/110` readings, BP medication adherence, daily averages, recovery vitals, flagged symptoms, and chronological BP table.
  - **Print / Save PDF** with clean light `@media print` layout.
  - **Copy Portal Summary** formatted for MyChart / OB-GYN patient portal messages.
  - **Download CSV** for full records.

### 4. Settings & Sync (`/settings`)
- **AMOLED Dark / Light Background** per-device toggle.
- **Medication Schedule Manager:** Enable, disable, add, or remove BP medications and daily supplements.
- **Units & Daily Targets:** Customize delivery date, `oz`/`ml`, `mi`/`km`, `°F`/`°C`, `lbs`/`kg`, hydration/walk/sleep targets, and BP check times.
- **Private Supabase Cloud Sync:** Works offline in **Local Device Mode** out of the box, or syncs in real time across phones via Supabase Realtime with strict authenticated email allowlist RLS.

---

## Getting Started

### 1. Local Setup
```sh
cd "Project Lumen"
npm install
npm run dev
```
Open `http://localhost:3000` on your computer (or `http://<your-mac-ip>:3000` on your phone over the same Wi-Fi).

### 2. Enable Private Supabase Sign-In & Cloud Sync (Optional)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql).
3. In **Authentication → Users**, create accounts for authorized family members (and optionally disable public signups under **Authentication → Sign In / Providers**).
4. Authorize those emails for your profile UUID by running the `INSERT INTO public.profile_members` snippet at the bottom of [`supabase/schema.sql`](./supabase/schema.sql).
5. Copy [`.env.example`](./.env.example) to `.env.local` and paste your `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
6. Tap **Sign In** on the **Today** header (or in **Settings**) using Email + Password or Magic Link. Signing in on a second phone automatically discovers your authorized profile from `public.profile_members` and syncs in real time. Unauthenticated visitors remain in private Local Device Mode.

### 3. Deploy to Vercel & Install on Your Phone (No App Store Needed)

Project Lumen includes a pre-configured [`vercel.json`](./vercel.json) with PWA service-worker cache headers and security headers.

#### Option A: Deploy via Vercel CLI
```sh
cd "Project Lumen"
npx vercel
```
Add your Supabase environment variables for production:
```sh
npx vercel env add NEXT_PUBLIC_SUPABASE_URL production
npx vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
npx vercel --prod
```

#### Option B: Deploy via Vercel Dashboard (GitHub)
1. Push this repository to a private GitHub repo.
2. Import the repo at [vercel.com/new](https://vercel.com/new) (Next.js is auto-detected).
3. Under **Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (if using cloud sync), then click **Deploy**.
4. In Supabase **Authentication → URL Configuration**, add your Vercel URL (`https://your-app.vercel.app`) to **Site URL** and **Redirect URLs** (required if using Magic Link sign-in).

#### Install as a Home-Screen App
1. Open your deployed HTTPS URL in **Chrome** (Android/Pixel) or **Safari** (iOS).
2. Tap **⋮ → Add to Home screen → Install** (or **Share → Add to Home Screen** on iOS).

---

## Tech Stack
- **Framework:** Next.js 14 (App Router), React 18, TypeScript
- **Styling:** Tailwind CSS (class-based AMOLED Dark & Light themes + print stylesheet)
- **Charts & Icons:** Recharts, Lucide React
- **Offline & Sync:** Custom Service Worker PWA (`public/sw.js`), Supabase (`@supabase/supabase-js`)
