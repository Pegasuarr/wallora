# WALLORA — Drama & Anime Wallpaper Gallery

A responsive wallpaper gallery with a public visitor site and a separate authenticated admin dashboard.

## Features

- Public gallery with search and dynamic category filters
- Wallpaper detail page and device-targeted PDF download (phone, smartwatch, iPad/tablet, laptop, monitor)
- Separate admin login
- Admin can create, rename and delete categories without editing code
- Bulk image import and category assignment
- Wallpaper management and deletion
- Supabase PostgreSQL database, authentication and image storage
- Lazy-loaded gallery images and responsive layout

## 1. Requirements

- Node.js 20 or newer
- A Supabase account/project
- VS Code (or another editor)

## 2. Install

```bash
npm install
```

Copy `.env.example` to `.env` and add your Supabase project URL and anon/public key:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Find these in Supabase: Project Settings → API.

## 3. Set up Supabase

1. Open your Supabase project.
2. Open SQL Editor.
3. Paste and run the complete `supabase/schema.sql` file.
4. Open Authentication → Providers → Email and enable Email.
5. Open Authentication → Users → Add user. Create your own admin email and password.
6. Disable public sign-ups in Authentication settings. Admin accounts should be created by you, not by visitors.

The SQL creates the tables, public read access, authenticated admin write access, and a public `wallpapers` storage bucket.

**Security note:** the starter SQL grants content-management access to signed-in accounts. Keep public sign-ups disabled and only create trusted admin accounts. If you later invite multiple users, add a role-based admin table and restrict write policies to admin roles.

## 4. Run locally

```bash
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## 5. Use the website

- Public site: `/`
- Admin login: `/admin/login`
- After login, use the Admin panel:
  - **Categories:** add, rename or delete categories. New categories automatically appear in the public filter and upload form.
  - **Import wallpapers:** select multiple images and assign categories to all selected images.
  - **Wallpapers:** review and delete uploaded wallpapers.

The demo gallery appears when Supabase environment variables are not configured. Demo mode is for preview only; admin functions require Supabase.

## PDF download note

The download button creates a PDF page sized for the chosen device. It uses the original image unless a device-specific variant is supplied. To provide separate image files for each device, add the `variants` JSON to a wallpaper record, for example:

```json
{
  "phone": "https://.../phone.jpg",
  "watch": "https://.../watch.jpg",
  "tablet": "https://.../tablet.jpg",
  "laptop": "https://.../laptop.jpg",
  "monitor": "https://.../monitor.jpg"
}
```

This starter includes a device selector and PDF export. A dedicated admin UI for uploading separate device variants can be added as a next development step.

## Deploy

Build with:

```bash
npm run build
```

Deploy the project to Vercel or Netlify. Add the two `VITE_SUPABASE_*` environment variables in the hosting dashboard. Configure the host to rewrite unknown routes to `index.html` for React Router.

## Notes

- There is no hardcoded wallpaper or category count limit in the app. Practical capacity depends on your Supabase plan and storage.
- For very large galleries, add server-side pagination/infinite scrolling and image thumbnail generation.
- Use only images you own or have permission to publish.
