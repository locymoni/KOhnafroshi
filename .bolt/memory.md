# Project memory

## Product intent & audience

- «کهنه فروشی» — a Persian-language online marketplace for second-hand goods, explicitly modeled on Divar (Iranian classifieds app).
- Core flows: browse/search ads with category + city filters, submit a free ad (title, description, price or "توافقی", category, city, phone, image URL), view ad detail with seller contact, and an admin panel.
- Ads are user-submitted but require admin approval before publishing.
- Admin can approve/reject/delete ads, edit store info (name, phone, about text), and change the admin password from within the panel.
- Admin account exists with a specific email; credentials must never be stored in memory — the password-change feature inside the panel is required, and the email is pre-registered for potential recovery.

## Brand personality & voice

- Modern, polished, "aww-worthy" marketplace feel — aims to feel like a cutting-edge tech product, not a basic CRUD app.
- Fully Persian (Farsi) UI with RTL layout throughout.

## Visual design & UX direction

- Heavy emphasis on 3D/animated effects: ad cards tilt/rotate in 3D on mouse movement, animated glowing title effect, soft rotating background ring/gradient.
- Card-based ad grid with hover interactions; search bar plus filter controls (category, city) on the homepage.
- Admin access via a "مدیریت" button in the page header.
- Built with Vite + React, Tailwind CSS, lucide-react icons, `@/` path alias; presentation-style slide/deck framing was mentioned but the delivered result is a full app.

## Decisions, constraints & rationale

- Online database with row-level security policies for ads and settings; admin auth via email/password with the ability to rotate the password in-panel.
- Ad moderation workflow (pending → approved/rejected) chosen so public content is admin-controlled.
- Store settings (name, phone, about) are editable at runtime rather than hardcoded.
- Stack limited to the template defaults (Tailwind, lucide-react, hooks) unless the user requests otherwise (per `.bolt/prompt`).

## Open questions & assumptions

- The "presentation slide deck" phrasing conflicts with the app build; the delivered artifact is the full application — clarify if a slide-style presentation is also wanted.
- Image handling currently relies on user-provided image URLs; no upload pipeline confirmed.
- User account system (buyer/seller login beyond admin) not built; contact is via exposed phone numbers.
- No email-sending flow for password recovery; only in-panel password change exists.