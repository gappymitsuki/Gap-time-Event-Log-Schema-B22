# Event Types Reference

## Overview

This document describes all supported event types in the Gap-time Event Log Schema. Each event type has a specific `payload` structure defined in `schema/event-types/`.

## Event Type Summary

| Event Type | When It Fires | Primary Use Case | Schema File |
|------------|---------------|------------------|-------------|
| `qr_scan` | User scans a Gappy-related QR code | Track physical touchpoint engagement | `qr-scan.schema.json` |
| `activity_view` | User views activity detail or card | Measure activity interest and discovery | `activity-view.schema.json` |
| `activity_save` | User saves/favorites an activity | Track intent and trip planning | `activity-save.schema.json` |
| `booking_start` | User begins booking flow | Measure booking funnel entry | `booking-start.schema.json` |
| `booking_complete` | Booking successfully confirmed | Track conversions and revenue | `booking-complete.schema.json` |
| `booking_cancel` | Booking is cancelled | Understand cancellation patterns | `booking-cancel.schema.json` |
| `session_start` | User session begins | Session analytics and entry points | `session-start.schema.json` |
| `session_end` | User session ends | Session duration and engagement | `session-end.schema.json` |

---

## 1. QR Scan Event (`qr_scan`)

### When to Fire
When a user scans a Gappy-related QR code at a physical touchpoint (hotel lobby, poster, flyer, etc.).

### Payload Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `touchpointId` | string | Yes | Unique ID for the QR/touchpoint (e.g., `qr_shibuya_hotel_lobby_stand_01`) |
| `scanSurface` | enum | Yes | Physical surface: `flyer`, `poster`, `room_tent`, `lobby_stand`, `info_center_counter`, `table_tent`, `window_decal`, `other` |
| `scanResult` | enum | Yes | What the scan led to: `landing_page`, `activity_detail`, `download_app`, `partner_site`, `other` |
| `activity` | object | No | Reference to specific activity (if QR links directly to one) |

### Example
See `examples/valid/qr-scan-basic.json`

### Analytics Use Cases
- QR placement performance comparison
- Scan-to-view conversion rates
- Physical touchpoint ROI
- Area-level QR effectiveness

---

## 2. Activity View Event (`activity_view`)

### When to Fire
When a user views an activity detail page or card (web, mobile app, kiosk).

### Payload Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `activity` | object | Yes | Reference to the viewed activity |
| `viewSource` | enum | Yes | Source: `search_results`, `recommendation`, `qr_deep_link`, `saved_list`, `featured_carousel`, `category_browse`, `partner_widget`, `other` |
| `viewPosition` | integer | No | Position in list (1-indexed) |
| `timeOnViewMs` | integer | No | Time spent viewing (milliseconds) |

### Example
See `examples/valid/activity-view-web-widget.json`

### Analytics Use Cases
- Activity popularity ranking
- View source effectiveness
- Position-based conversion analysis
- Engagement time analysis

---

## 3. Activity Save Event (`activity_save`)

### When to Fire
When a user saves, favorites, or adds an activity to a list.

### Payload Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `activity` | object | Yes | Reference to the saved activity |
| `saveListType` | enum | Yes | List type: `wishlist`, `trip_plan`, `favorite`, `itinerary`, `other` |
| `gapTimeSlotMinutes` | integer | No | Time gap associated with this save (minutes) |
| `saveSource` | enum | No | Source that triggered save |

### Example
See `examples/valid/activity-save-mobile.json`

### Analytics Use Cases
- Save-to-book conversion rates
- Most saved activities
- Gap-time slot distribution
- Trip planning patterns

---

## 4. Booking Start Event (`booking_start`)

### When to Fire
When a user begins the booking flow (clicks "Book Now", enters booking form, etc.).

### Payload Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `activity` | object | Yes | Reference to activity being booked |
| `bookingFlowId` | string | Yes | Unique ID for this booking attempt (connect to `booking_complete`/`booking_cancel`) |
| `preferredStartTime` | string | No | ISO 8601 date-time for preferred start |
| `partySize` | integer | No | Number of people |
| `pricingSnapshot` | object | No | Price at booking start (`currency`, `pricePerPerson`, `totalPrice`) |

### Example
See `examples/valid/booking-start-web.json`

### Analytics Use Cases
- Booking funnel drop-off analysis
- Price sensitivity analysis
- Party size distribution
- Time-to-book patterns

---

## 5. Booking Complete Event (`booking_complete`)

### When to Fire
When a booking is successfully confirmed or pending confirmation.

### Payload Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `activity` | object | Yes | Reference to booked activity |
| `bookingFlowId` | string | Yes | Matches `booking_start` event |
| `bookingId` | string | Yes | Confirmation/booking ID |
| `status` | enum | Yes | `confirmed` or `pending` |
| `startTime` | string | Yes | ISO 8601 confirmed start time |
| `totalPrice` | number | No | Total price paid |
| `currency` | string | No | ISO 4217 currency code |
| `partySize` | integer | No | Number of people |

### Example
See `examples/valid/booking-complete-web.json`

### Analytics Use Cases
- Revenue tracking
- Conversion rate calculation
- Booking funnel completion time
- Partner performance comparison

---

## 6. Booking Cancel Event (`booking_cancel`)

### When to Fire
When a booking is cancelled (by user, staff, or system).

### Payload Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `activity` | object | Yes | Reference to cancelled activity |
| `bookingId` | string | Yes | Booking ID being cancelled |
| `cancelSource` | enum | Yes | Who cancelled: `user`, `staff`, `system`, `no_show`, `payment_failed` |
| `bookingFlowId` | string | No | Original booking flow ID |
| `cancelReason` | string | No | Free text or codified reason |

### Example
See `examples/invalid/` (create if needed)

### Analytics Use Cases
- Cancellation rate by activity/partner
- Cancellation reason analysis
- Time-to-cancellation patterns
- Refund impact analysis

---

## 7. Session Start Event (`session_start`)

### When to Fire
When a user begins a session (opens app, lands on widget, starts kiosk interaction).

### Payload Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `sessionId` | string | Yes | Session identifier (should match `actor.sessionId`) |
| `entryPoint` | enum | Yes | How session started: `qr_scan`, `direct_url`, `widget`, `app_home`, `search_engine`, `social_media`, `email_link`, `other` |
| `initialAreaCode` | string | No | Area where session started |
| `landingUrl` | string | No | URL or deep link where session began |

### Example
See `examples/valid/session-start-kiosk.json`

### Analytics Use Cases
- Session source attribution
- Entry point effectiveness
- Area-based session patterns
- Campaign landing page performance

---

## 8. Session End Event (`session_end`)

### When to Fire
When a session ends (user closes app, navigates away, times out).

### Payload Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `sessionId` | string | Yes | Session identifier (matches `session_start`) |
| `reason` | enum | Yes | End reason: `timeout`, `user_close`, `navigate_away`, `app_background`, `completed_booking`, `unknown` |
| `durationSeconds` | integer | No | Total session duration |
| `pageViewCount` | integer | No | Number of pages/screens viewed |

### Example
```json
{
  "eventType": "session_end",
  "payload": {
    "sessionId": "sess_kiosk_narita_20250315_101530",
    "reason": "timeout",
    "durationSeconds": 180,
    "pageViewCount": 5
  }
}
```

### Analytics Use Cases
- Session duration analysis
- Engagement depth (page views)
- Abandonment vs. completion rates
- Session quality scoring

---

## Event Flow Examples

### Typical QR-to-Booking Flow
```
1. qr_scan          → User scans QR at hotel lobby
2. session_start    → Session begins
3. activity_view    → User views activity details
4. activity_save    → User saves to trip plan
5. activity_view    → User views again later
6. booking_start    → User begins booking
7. booking_complete → Booking confirmed
8. session_end      → Session ends
```

### Browse-to-Save Flow
```
1. session_start    → User opens partner website
2. activity_view    → Browse activities
3. activity_view    → View another activity
4. activity_save    → Save favorite
5. session_end      → Close browser
```

### Cancellation Flow
```
1. booking_cancel   → Standalone event (references existing bookingId)
```

---

## Payload Validation

Each event type's payload is validated by its corresponding schema in `schema/event-types/`. The root schema (`index.schema.json`) uses if/then conditionals to ensure the payload matches the `eventType`.

To validate an event:
```bash
npx ts-node tools/validate.ts path/to/event.json
```

---

## Next Steps

- Understand common components: [03-actor-context-location.md](./03-actor-context-location.md)
- Set up attribution tracking: [04-attribution-and-utm.md](./04-attribution-and-utm.md)
- Learn validation: [05-validation-guide.md](./05-validation-guide.md)
- See analytics examples: [06-warehouse-and-analytics-examples.md](./06-warehouse-and-analytics-examples.md)
