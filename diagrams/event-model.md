# Gap-time Event Model Diagram

## Event Envelope Structure

```
┌─────────────────────────────────────────────────────────────────────┐
│                         GapTimeEvent                                │
│                     (Event Envelope)                                │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  eventId: string (UUID)                                            │
│  eventType: enum (qr_scan | activity_view | ...)                   │
│  eventVersion: string (1.0.0)                                      │
│  occurredAt: ISO 8601 date-time                                    │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────┐     │
│  │ actor (REQUIRED)                                          │     │
│  ├──────────────────────────────────────────────────────────┤     │
│  │  actorId: string (hashed/pseudonymous)                   │     │
│  │  actorType: enum (anonymous|logged_in|kiosk|...)         │     │
│  │  sessionId: string (optional)                            │     │
│  │  deviceId: string (optional)                             │     │
│  │  preferredLanguage: BCP-47 code                          │     │
│  └──────────────────────────────────────────────────────────┘     │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────┐     │
│  │ context (REQUIRED)                                        │     │
│  ├──────────────────────────────────────────────────────────┤     │
│  │  partnerId: string                                       │     │
│  │  integrationId: string                                   │     │
│  │  channel: enum (web|mobile_web|native_app|...)           │     │
│  │  deviceCategory: enum (desktop|mobile|tablet|...)        │     │
│  │  userAgent: string (optional)                            │     │
│  │  appVersion: string (optional)                           │     │
│  │  widgetType: string (optional)                           │     │
│  │  experimentVariant: string (optional)                    │     │
│  └──────────────────────────────────────────────────────────┘     │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────┐     │
│  │ location (REQUIRED)                                       │     │
│  ├──────────────────────────────────────────────────────────┤     │
│  │  areaCode: string                                        │     │
│  │  venueId: string (optional)                              │     │
│  │  venueName: string (optional)                            │     │
│  │  latitude: number/null (optional)                        │     │
│  │  longitude: number/null (optional)                       │     │
│  │  floor: string (optional)                                │     │
│  └──────────────────────────────────────────────────────────┘     │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────┐     │
│  │ attribution (OPTIONAL)                                    │     │
│  ├──────────────────────────────────────────────────────────┤     │
│  │  source: string                                          │     │
│  │  medium: string                                          │     │
│  │  campaign: string                                        │     │
│  │  content: string                                         │     │
│  │  term: string                                            │     │
│  │  referrerUrl: string                                     │     │
│  │  utmParams: object (flexible)                            │     │
│  └──────────────────────────────────────────────────────────┘     │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────┐     │
│  │ payload (REQUIRED)                                        │     │
│  ├──────────────────────────────────────────────────────────┤     │
│  │  Event-type-specific fields                             │     │
│  │  (validated based on eventType)                          │     │
│  │                                                           │     │
│  │  See event-specific diagrams below                       │     │
│  └──────────────────────────────────────────────────────────┘     │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────┐     │
│  │ debug (OPTIONAL)                                          │     │
│  ├──────────────────────────────────────────────────────────┤     │
│  │  Flexible object for debugging info                      │     │
│  │  (raw headers, IPs, request IDs, etc.)                   │     │
│  └──────────────────────────────────────────────────────────┘     │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Event Type: QR Scan

```
┌─────────────────────────────────────────────────┐
│ Event Type: qr_scan                            │
├─────────────────────────────────────────────────┤
│ payload:                                       │
│   touchpointId: string (REQUIRED)             │
│   scanSurface: enum (REQUIRED)                │
│     - flyer                                    │
│     - poster                                   │
│     - room_tent                                │
│     - lobby_stand                              │
│     - info_center_counter                      │
│     - table_tent                               │
│     - window_decal                             │
│     - other                                    │
│   scanResult: enum (REQUIRED)                 │
│     - landing_page                             │
│     - activity_detail                          │
│     - download_app                             │
│     - partner_site                             │
│     - other                                    │
│   activity: ActivityRef (OPTIONAL)            │
│     ├─ activityId                              │
│     ├─ partnerActivityId                       │
│     ├─ activitySource                          │
│     ├─ activityVersion                         │
│     └─ gapTimeSlotMinutes                      │
└─────────────────────────────────────────────────┘
```

---

## Event Type: Activity View

```
┌─────────────────────────────────────────────────┐
│ Event Type: activity_view                      │
├─────────────────────────────────────────────────┤
│ payload:                                       │
│   activity: ActivityRef (REQUIRED)            │
│     ├─ activityId                              │
│     ├─ partnerActivityId                       │
│     ├─ activitySource                          │
│     ├─ activityVersion                         │
│     └─ gapTimeSlotMinutes                      │
│   viewSource: enum (REQUIRED)                 │
│     - search_results                           │
│     - recommendation                           │
│     - qr_deep_link                             │
│     - saved_list                               │
│     - featured_carousel                        │
│     - category_browse                          │
│     - partner_widget                           │
│     - other                                    │
│   viewPosition: integer (OPTIONAL)            │
│   timeOnViewMs: integer (OPTIONAL)            │
└─────────────────────────────────────────────────┘
```

---

## Event Type: Activity Save

```
┌─────────────────────────────────────────────────┐
│ Event Type: activity_save                      │
├─────────────────────────────────────────────────┤
│ payload:                                       │
│   activity: ActivityRef (REQUIRED)            │
│   saveListType: enum (REQUIRED)               │
│     - wishlist                                 │
│     - trip_plan                                │
│     - favorite                                 │
│     - itinerary                                │
│     - other                                    │
│   gapTimeSlotMinutes: integer (OPTIONAL)      │
│   saveSource: enum (OPTIONAL)                 │
└─────────────────────────────────────────────────┘
```

---

## Event Type: Booking Start

```
┌─────────────────────────────────────────────────┐
│ Event Type: booking_start                      │
├─────────────────────────────────────────────────┤
│ payload:                                       │
│   activity: ActivityRef (REQUIRED)            │
│   bookingFlowId: string (REQUIRED)            │
│   preferredStartTime: ISO 8601 (OPTIONAL)     │
│   partySize: integer (OPTIONAL)               │
│   pricingSnapshot: object (OPTIONAL)          │
│     ├─ currency: ISO 4217                      │
│     ├─ pricePerPerson: number                  │
│     └─ totalPrice: number                      │
└─────────────────────────────────────────────────┘
```

---

## Event Type: Booking Complete

```
┌─────────────────────────────────────────────────┐
│ Event Type: booking_complete                   │
├─────────────────────────────────────────────────┤
│ payload:                                       │
│   activity: ActivityRef (REQUIRED)            │
│   bookingFlowId: string (REQUIRED)            │
│   bookingId: string (REQUIRED)                │
│   status: enum (REQUIRED)                     │
│     - confirmed                                │
│     - pending                                  │
│   startTime: ISO 8601 (REQUIRED)              │
│   totalPrice: number (OPTIONAL)               │
│   currency: ISO 4217 (OPTIONAL)               │
│   partySize: integer (OPTIONAL)               │
└─────────────────────────────────────────────────┘
```

---

## Event Type: Booking Cancel

```
┌─────────────────────────────────────────────────┐
│ Event Type: booking_cancel                     │
├─────────────────────────────────────────────────┤
│ payload:                                       │
│   activity: ActivityRef (REQUIRED)            │
│   bookingId: string (REQUIRED)                │
│   cancelSource: enum (REQUIRED)               │
│     - user                                     │
│     - staff                                    │
│     - system                                   │
│     - no_show                                  │
│     - payment_failed                           │
│   bookingFlowId: string (OPTIONAL)            │
│   cancelReason: string (OPTIONAL)             │
└─────────────────────────────────────────────────┘
```

---

## Event Type: Session Start

```
┌─────────────────────────────────────────────────┐
│ Event Type: session_start                      │
├─────────────────────────────────────────────────┤
│ payload:                                       │
│   sessionId: string (REQUIRED)                │
│   entryPoint: enum (REQUIRED)                 │
│     - qr_scan                                  │
│     - direct_url                               │
│     - widget                                   │
│     - app_home                                 │
│     - search_engine                            │
│     - social_media                             │
│     - email_link                               │
│     - other                                    │
│   initialAreaCode: string (OPTIONAL)          │
│   landingUrl: string (OPTIONAL)               │
└─────────────────────────────────────────────────┘
```

---

## Event Type: Session End

```
┌─────────────────────────────────────────────────┐
│ Event Type: session_end                        │
├─────────────────────────────────────────────────┤
│ payload:                                       │
│   sessionId: string (REQUIRED)                │
│   reason: enum (REQUIRED)                     │
│     - timeout                                  │
│     - user_close                               │
│     - navigate_away                            │
│     - app_background                           │
│     - completed_booking                        │
│     - unknown                                  │
│   durationSeconds: integer (OPTIONAL)         │
│   pageViewCount: integer (OPTIONAL)           │
└─────────────────────────────────────────────────┘
```

---

## Typical Event Flow: QR to Booking

```
User Journey Timeline:
═══════════════════════════════════════════════════════════════

1. QR Scan at Hotel Lobby
   ┌──────────────────────┐
   │ qr_scan              │  User scans QR code on hotel flyer
   │ touchpointId: ...    │  Redirects to activity landing page
   └──────────────────────┘

2. Session Begins
   ┌──────────────────────┐
   │ session_start        │  Mobile browser opens
   │ entryPoint: qr_scan  │  Session tracking begins
   └──────────────────────┘

3. Activity Discovery
   ┌──────────────────────┐
   │ activity_view        │  User views TeamLab activity
   │ viewSource:          │  Sees details, pricing, times
   │   qr_deep_link       │
   └──────────────────────┘

4. Save for Later
   ┌──────────────────────┐
   │ activity_save        │  User adds to trip plan
   │ saveListType:        │  For their 90-minute gap time
   │   trip_plan          │
   └──────────────────────┘

5. Return Later to Book
   ┌──────────────────────┐
   │ activity_view        │  User revisits saved activity
   │ viewSource:          │
   │   saved_list         │
   └──────────────────────┘

6. Start Booking
   ┌──────────────────────┐
   │ booking_start        │  Click "Book Now"
   │ bookingFlowId: abc   │  Enter party size, date
   └──────────────────────┘

7. Complete Booking
   ┌──────────────────────┐
   │ booking_complete     │  Payment processed
   │ bookingFlowId: abc   │  Confirmation received
   │ status: confirmed    │
   └──────────────────────┘

8. Session Ends
   ┌──────────────────────┐
   │ session_end          │  User closes browser
   │ reason:              │  Journey complete!
   │   completed_booking  │
   └──────────────────────┘

═══════════════════════════════════════════════════════════════
```

---

## Data Flow Architecture

```
┌─────────────────────┐
│  Partner Systems    │
│  (Hotels, DMOs,     │
│   Malls, OTAs)      │
└──────────┬──────────┘
           │
           │ Generate events
           │ (JSON)
           ▼
┌─────────────────────┐
│  Validation Layer   │
│  (ajv + schemas)    │
└──────────┬──────────┘
           │
           │ Valid events
           ▼
┌─────────────────────┐
│  Ingestion API      │
│  (REST/Stream)      │
└──────────┬──────────┘
           │
           │ NDJSON stream
           ▼
┌─────────────────────┐
│  Data Warehouse     │
│  (BigQuery/         │
│   Snowflake)        │
└──────────┬──────────┘
           │
           │ SQL queries
           ▼
┌─────────────────────┐
│  Analytics &        │
│  Dashboards         │
│  (Looker/Tableau)   │
└─────────────────────┘
```

---

## Schema Relationships

```
index.schema.json (Root validator)
├── event-envelope.schema.json
│   ├── common/actor.schema.json
│   ├── common/context.schema.json
│   ├── common/location.schema.json
│   ├── common/attribution.schema.json (optional)
│   └── payload: (one of)
│       ├── event-types/qr-scan.schema.json
│       │   └── common/activity-ref.schema.json (optional)
│       ├── event-types/activity-view.schema.json
│       │   └── common/activity-ref.schema.json
│       ├── event-types/activity-save.schema.json
│       │   └── common/activity-ref.schema.json
│       ├── event-types/booking-start.schema.json
│       │   └── common/activity-ref.schema.json
│       ├── event-types/booking-complete.schema.json
│       │   └── common/activity-ref.schema.json
│       ├── event-types/booking-cancel.schema.json
│       │   └── common/activity-ref.schema.json
│       ├── event-types/session-start.schema.json
│       └── event-types/session-end.schema.json
```

---

For more details, see the documentation in `docs/`.
