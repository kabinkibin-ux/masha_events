# Masha API

Express + Mongoose backend. Run from this directory with `npm install`, copy
`.env.example` to `.env`, set `MONGODB_URI` and a random `SESSION_SECRET` of at
least 32 characters, then use `npm start`. The API listens on `PORT` (4000 by
default). It can start without MongoDB for health diagnostics; all data APIs
return a JSON `503 database_unavailable` error until the connection is ready.

## Smart Bulk Upload

Open **Admin → Menu → Menu items → Smart Bulk Upload**. Use a menu document,
an image folder, ZIP or individual files, or combine both inputs.
Excel (.xlsx and .xls), CSV, PDF, Word (.docx), and plain text (.txt) are
accepted. No filename column or fixed template is required. The extractor keeps
document dish names and imports prices and descriptions when supplied. The
existing menu schema has categories and no separate subcategory field.

Select **Analyse & Match Dishes**. Review the proposed images and published
categories, choose any missing images in the gallery, verify the dishes, and
select only the verified records to import. Document-only imports can save
verified dishes without photos, which can be added later in Edit Dish.
Image-only imports suggest names and existing categories from vision and
filename evidence. An image can be reused only with explicit approval.
Images that were not attached to a dish remain in the upload gallery.

The importer accepts documents up to 12 MB and up to 250 dishes per document.
PDFs can contain up to 40 pages, including up to 12 pages requiring OCR.
Scanned pages use bundled English OCR, and OCR rows require review. Excel can
contain up to 40 worksheets. The image collection supports up to 250 images
and 250 MB of extracted image data, with the existing `MAX_UPLOAD_BYTES` limit
per image. ZIP files are read into browser objects without filesystem
extraction. Uploaded document text is never sent to the vision provider.

Run the backend on Node.js 22.13 or newer. Set `OPENAI_API_KEY` in
`server/.env` and restart the API to enable visual recognition for JPEG, PNG,
and WebP. The default model is `gpt-4.1-mini`. Set
`OPENAI_MENU_VISION_MODEL` to override it with a vision model that supports
Structured Outputs. Only dish photos are sent to the OpenAI Responses API.
Without vision access, filename and folder matching plus manual assignment
remain available.

- `GET /api/admin/menu-bulk` returns published categories and upload limits.
- `POST /api/admin/menu-bulk/document` accepts multipart `document` and returns
  extracted dish IDs, editable fields, source information, OCR warnings, and
  a token for each document dish.
- `POST /api/admin/menu-bulk/duplicates` checks up to 25 named, categorized
  dishes at a time.
- `POST /api/admin/menu-bulk/:id/analyse` accepts multipart `image` and
  optional `originalFilename`. The route ID identifies the image. The response
  includes the image hash, visual evidence, and a 24-hour token bound to the
  image bytes, image ID, and admin.
- `POST /api/admin/menu-bulk/:id/save` takes the dish ID in the route and the
  image ID as `imageId`. Send multipart `image`, `token`, `verified=true`,
  `name`, and `categoryId`, with optional `price`, `description`, and
  `reuseImage=true`. For a document-only save, send JSON with the same dish
  fields, `verified: "true"`, and its `documentToken` instead of an image.
  Repeating the same dish and image assignment returns the saved item.

The routes use the existing admin session and CSRF checks. Duplicate checks
compare normalized dish names within categories, stored image references, and
hashes for locally uploaded images. External image URLs are not downloaded for
hashing. In production, set `UPLOAD_DIR` to an absolute path on a mounted
persistent volume and back it up with MongoDB.

To run the isolated MongoDB integration test, set `MONGOD_TEST_BINARY` to a
local `mongod` executable and run `npm test`. It uses its own temporary
database directory.

## Response conventions

Successful singleton responses use `{ "data": { ... } }`; public lists and
standard admin resource lists use `{ "data": [ ... ] }`. Admin resource lists
include pagination metadata alongside `data`; the enquiry list uses the
frontend-specific `{ "data": { "items": [...], "pages": 0 } }` shape.
Errors use `{ "error": { "code": "...", "message": "...", "details": {} } }`
(`details` is omitted when not applicable).

Public menu has a fixed integration shape:

```json
{
  "data": {
    "categories": [{ "id": "…", "name": "Veg", "slug": "veg", "displayOrder": 0 }],
    "items": [{
      "id": "…", "name": "…", "slug": "…", "description": "…",
      "categoryId": "…", "foodType": "veg", "image": "…",
      "isAvailable": true, "isPublished": true, "displayOrder": 0
    }]
  }
}
```

`GET /api/public/services`, `/pricing`, `/events`, `/content`, and `/reviews`
return `{ "data": [...] }` and include only published records (reviews must
have approved status). Public gallery lists require an explicit placement as
documented below. Content records have the stable shape
`{ "key", "title", "value", "image", "altText", "isPublished" }`; `value` is
plain text, `image`/`altText` are empty strings when unused, and only published
records are returned. Content is looked up by key at `/api/public/content/:key`.
`GET /api/public/events` continues to return the existing published event
categories. `GET /api/public/event-categories` adds the published event count
to each category. Individual event listings are available at
`GET /api/public/event-categories/:categorySlug/items` and accept an optional
case-insensitive exact `location` filter. Event details are available at
`GET /api/public/event-categories/:categorySlug/items/:eventSlug`. The API only
returns published events under published categories. Details include optional
venue, date, ordered `galleryImages` and `galleryCaptions`, and ordered
`videos` entries with `url`, `title`, and optional `thumbnail`.
Seeded keys use current frontend defaults: `home.who.heading`,
`home.about.heading`, `home.about.description`, `home.gallery.heading`,
`home.gallery.subtitle`, `home.menu.heading`, `home.menu.description`,
`home.events.heading`, `home.reviews.heading`, `home.reviews.description`,
`home.contact.heading`, `home.contact.description`, `home.contact.followup`,
`about.story.heading`, `about.story.paragraphs` (newline-separated paragraphs),
`about.founder.heading`, `about.founder.description`, `about.passion.heading`,
`about.passion.description`, `services.intro`, `menu.intro`, `events.intro`,
`booking.intro`, and `booking.intro.details`. Business contact details are
managed through Settings. Unconfigured `footer.email` and
`footer.address` values are intentionally not invented.
`GET /api/public/settings` returns `{ "data": { "business": { "phone": "...",
"email": "...", "address": "...", "socialLinks": {} }, "notifications":
{ "emailConfigured": false } } }` with only configured business values present.
It reads only explicitly public contact/social fields and never exposes other
setting values. New public reviews are published immediately; hidden reviews
are excluded from the public list and private admin notes are never exposed. Public
write routes are `POST /api/public/enquiries` and `POST /api/public/reviews`;
both require the session cookie and `X-CSRF-Token` returned by
`GET /api/auth/csrf`, but do not require administrator authentication. Reviews
appear in the public list as soon as submission succeeds.

`GET /api/public/video-reviews` returns only published video testimonials,
newest first. Items include their public video URL, optional poster, customer
name, event type, and duration when available; internal storage keys are not
exposed.

## Health and authentication

- `GET /api/health`: liveness; does not depend on MongoDB.
- `GET /api/ready` or `/api/health/ready`: returns 503 with database state until connected.
- `GET /api/auth/csrf`: starts/returns a session-bound CSRF token; response is not cacheable.
- `POST /api/auth/login`: `{ "email": "...", "password": "..." }`; send the token as `X-CSRF-Token`.
- `GET /api/auth/me`: `{ "data": { "admin": { "id", "email", "name", "role" } } }`.
- `POST /api/auth/logout`: requires `X-CSRF-Token`, destroys the session and expires the HTTP-only cookie.
- `POST /api/auth/change-password`: requires CSRF and an authenticated session; body is
  `{ "currentPassword": "...", "newPassword": "..." }`; new password minimum is 12 characters.

Successful login rotates the session ID and CSRF token. Password change rotates
the session ID and invalidates pre-change sessions while retaining the current
browser's CSRF token for continued administration.
Sessions use MongoDB in production. Set `COOKIE_SECURE=true` behind HTTPS; configure
`TRUST_PROXY` when TLS terminates at a trusted reverse proxy. Browser origins are
restricted to `CORS_ORIGINS` and cookies require credentials from the client.
The development default allows both `http://localhost:5173` and
`http://127.0.0.1:5173`.

## Admin resources

All routes below require a session and CSRF token for writes:

| Resource | URL |
| --- | --- |
| Menu categories | `/api/admin/categories` |
| Menu items | `/api/admin/menu` |
| Services | `/api/admin/services` |
| Pricing plans | `/api/admin/pricing` |
| Events | `/api/admin/events` |
| Individual events | `/api/admin/event-items` |
| Gallery/media records | `/api/admin/media` |
| Page content | `/api/admin/content` |
| Settings | `/api/admin/settings` |
| Enquiries | `/api/admin/enquiries` |
| Reviews | `/api/admin/reviews` |
| Video testimonials | `/api/admin/video-reviews` |
| Audit records (read-only) | `/api/admin/audit-logs` |
| Dashboard counts | `/api/admin/dashboard` |

Mutable resource collections support `GET`, `POST`, `GET /:id`, `PATCH /:id`, and
`DELETE /:id`. Lists accept `page`, `limit` (maximum 100), `search`/`q`,
`sort`, `order`, and resource-specific scalar filters. Menu, category, service,
pricing, event, media, and content lists return `{ "data": [...] }` plus
pagination metadata. Settings `GET` and `PATCH` return
`{ "data": { "business": { ... }, "notifications": { "emailConfigured": true } } }`.
Enquiry lists accept `page`, `limit`, `search`,
`status`, `eventType`, `eventDate`, and `submittedDate`, returning
`{ "data": { "items": [...], "pages": 1 } }`. Audit records deliberately cannot
be changed or deleted. The dashboard returns `stats`, `recentEnquiries`, and
`bookingStatus` under `data`.
Mutations are audit logged. Upload an image as multipart field `image` to
`POST /api/admin/media` (or `/api/admin/media/upload`); the existing admin
client's `file` field is also accepted. The Gallery & Media page uses
`POST /api/admin/media/upload/events-gallery`, which assigns and publishes the
image only in the Events Gallery. Other uploads are unassigned unless an
administrator explicitly sets gallery placements. Public gallery requests
must specify `placement=home-gallery` or `placement=events-gallery`; results
include only published media assigned to that placement. Only matching JPEG,
PNG, and WebP signatures and MIME types are accepted. Files are stored under
`UPLOAD_DIR` with random names.
Video testimonials are separate from text reviews. `GET /api/admin/video-reviews`
lists all records; `POST /api/admin/video-reviews` accepts a multipart `file`
field (MP4 or WebM, up to 100 MB), optional `customerName`, `eventType`,
`posterUrl`, and `duration` fields, and publishes the record after its file and
MongoDB record are saved. `DELETE /api/admin/video-reviews/:id` removes the
selected record and its uniquely named video file, but never deletes a poster
from the shared media library. Upload and delete require the existing admin
session and CSRF token. Uploads stream to disk and are checked against the file
signature as well as the extension and MIME type.

Video files are served from `/video-uploads/` with HTTP range support. In
development, `VIDEO_UPLOAD_DIR` defaults to `./uploads/videos`. Production
requires `VIDEO_UPLOAD_DIR` to be an absolute path on a mounted persistent
volume; ephemeral deployment storage is not treated as persistent. Set
`MAX_VIDEO_UPLOAD_BYTES` to a value from 1 through 104857600 (100 MB) to
configure the upload limit. Configure the production proxy to permit that
request-body size and long-running uploads as well.
Individual events reference the existing event-category records by `categoryId`.
The Our Works Manager uses the existing `/api/admin/events` and
`/api/admin/event-items` resources. A new event can provide a UUID `creationKey`
for retry-safe creation. Automatic event slugs get a numeric suffix when
another event in the same category already uses the same slug. Explicit slugs
must be unique within a category. Publication supports `draft`, `published`,
`unpublished` and `archived`. Archived events can be restored as drafts.
The legacy `isPublished` field still works. Deleting an event archives it.
A category cannot be deleted while individual events still reference it.

Our Works uploads use `POST /api/admin/media/event-photo` (JPEG, PNG, WebP, up
to `MAX_UPLOAD_BYTES`) and `POST /api/admin/media/event-video` (MP4 or WebM,
up to `MAX_VIDEO_UPLOAD_BYTES`, capped at 100 MB). Both accept one `file` per
multipart request and require admin authentication and CSRF. Files live on the
existing upload volumes and only references are stored in the existing MongoDB
collections. Production requires absolute `UPLOAD_DIR` and `VIDEO_UPLOAD_DIR`
paths on mounted persistent storage. New uploads are served through
`/api/public/event-media/:kind/:filename` for authenticated previews or
published references. Existing shared upload URLs keep their current behavior.
Approved links are YouTube and direct HTTPS MP4/WebM. Removing media from an
event removes its association and preserves the shared asset.

The schema changes are additive. In the `server` directory, run
`node scripts/check-portfolio-indexes.js` for a read-only check against the
`masha` database. Review duplicate category/slug groups before enabling the
unique compound index on `eventitems`. Retry-safe creates also use a unique
sparse `creationKey` index. No seed or data rewrite is required.

## Initial setup, seed, email

`npm run admin:setup` creates one administrator only when none exists. It prompts
for email and a hidden password; for a non-interactive one-time invocation,
set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the process environment. Never put
those values in source or commit them.
To reset an existing administrator password, run `npm run admin:reset` in an
interactive terminal. It prompts for the account email and masked new password,
then invalidates existing admin sessions.

`npm run seed` is idempotent and inserts only missing category, service, pricing,
ten illustrative menu items, event-category, two illustrative individual events
per seeded event category, and available homepage/about/section content records.
It uses existing frontend images and sample menu/event copy, preserves existing
records, and does not fabricate review quotes or customer data. Gallery records
remain empty until uploaded by an administrator.

Email notifications are optional. If `SMTP_HOST`, `MAIL_FROM`, and
`ADMIN_NOTIFICATION_EMAIL` are configured, booking and review submission sends
a best-effort notification. Mail transport failures are logged without losing
the submitted database record.

## Tests

`npm test` runs validation, CSRF/session boundary, response envelope, security
configuration, and unavailable-database checks without requiring MongoDB.
