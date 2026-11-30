# Architecture

## Stack Choice
- **Vanilla JS + PHP:** Avoided frameworks like React or Laravel to keep the application lightweight, easily portable in XAMPP, and aligned with the "no vibe product" aesthetic.
- **MySQL:** Relational database is perfect for structured data (visitor names, upload timestamps, visibility toggles).
- **Polling vs WebSockets:** Polling was chosen over WebSockets because XAMPP (Apache) does not natively support long-lived WebSocket connections without a dedicated server (like Ratchet or Node.js). Polling every 3 seconds is sufficient for this use case.

## Data Model

The database consists of a single table: `photos`.

| Column | Type | Description |
|--------|------|-------------|
| `id` | INT (PK) | Auto-incrementing identifier. |
| `visitor_token_hash` | VARCHAR | Hashed token (used for security, prevents raw token leaks). |
| `visitor_id` | VARCHAR | Short public ID (used to group photos by visitor). |
| `name` | VARCHAR | Visitor's provided name. |
| `file_path` | VARCHAR | Path to the image in the uploads folder. |
| `uploaded_at` | DATETIME | Timestamp of upload. |
| `is_visible` | BOOLEAN | Soft-delete flag (if true, shows on display). |

## Diagram

```mermaid
sequenceDiagram
    participant User
    participant Frontend (index.html)
    participant Backend (PHP)
    participant DB (MySQL)

    User->>Frontend (index.html): Selects photo & clicks Upload
    Frontend (index.html)->>Backend (PHP): POST api/upload.php (with X-Visitor-Token)
    Backend (PHP)->>DB (MySQL): Verify token count limit
    DB (MySQL)-->>Backend (PHP): Count OK
    Backend (PHP)->>Backend (PHP): Validate file (MIME, size)
    Backend (PHP)->>Backend (PHP): Save to api/uploads/
    Backend (PHP)->>DB (MySQL): INSERT photo record
    DB (MySQL)-->>Backend (PHP): Return photo ID
    Backend (PHP)-->>Frontend (index.html): 200 OK + Photo JSON

    Note over User, DB (MySQL): Display Page (display.html)

    loop Every 3 seconds
        Frontend (display.html)->>Backend (PHP): GET api/slides.php?since=0
        Backend (PHP)->>DB (MySQL): SELECT visible photos
        DB (MySQL)-->>Backend (PHP): Return rows
        Backend (PHP)-->>Frontend (display.html): JSON (Photos & Visible IDs)
        Frontend (display.html)->>Frontend (display.html): Update UI (Add/Remove)
    end