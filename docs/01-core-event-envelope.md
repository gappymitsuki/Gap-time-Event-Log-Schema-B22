# Core Event Envelope

## Overview

Every gap-time event follows the same top-level structure called the **GapTimeEvent envelope**. This envelope provides consistency across all event types and ensures essential metadata is always present.

## Schema Location

- **Envelope Schema**: `schema/event-envelope.schema.json`
- **Root Validator**: `schema/index.schema.json`

## Top-Level Structure

```json
{
  "eventId": "string (required)",
  "eventType": "enum (required)",
  "eventVersion": "string (required)",
  "occurredAt": "ISO 8601 date-time (required)",
  "actor": "object (required)",
  "context": "object (required)",
  "location": "object (required)",
  "attribution": "object (optional)",
  "payload": "object (required)",
  "debug": "object (optional)"
}
```

## Field Reference

### `eventId` (required)

**Type:** `string`
**Format:** UUID recommended (but not enforced)
**Max Length:** 255 characters

Unique identifier for this specific event. Should be globally unique across all events.

**Example:**
```json
"eventId": "550e8400-e29b-41d4-a716-446655440000"
```

**Best Practices:**
- Use UUIDv4 for guaranteed uniqueness
- Generate client-side before sending
- Include in logs for debugging and de-duplication

---

### `eventType` (required)

**Type:** `string`
**Allowed Values:**
- `qr_scan`
- `activity_view`
- `activity_save`
- `booking_start`
- `booking_complete`
- `booking_cancel`
- `session_start`
- `session_end`

Specifies the type of event. The `payload` structure must match this type.

**Example:**
```json
"eventType": "qr_scan"
```

---

### `eventVersion` (required)

**Type:** `string`
**Format:** Semantic versioning (e.g., `1.0.0`)

Schema version for this event type. Allows for backward-compatible evolution of event structures.

**Example:**
```json
"eventVersion": "1.0.0"
```

**Versioning Guidelines:**
- **Major** (1.x.x): Breaking changes to required fields
- **Minor** (x.1.x): New optional fields added
- **Patch** (x.x.1): Documentation or validation changes

---

### `occurredAt` (required)

**Type:** `string`
**Format:** ISO 8601 date-time with timezone offset

Timestamp when the event actually occurred (not when it was logged or ingested).

**Example:**
```json
"occurredAt": "2025-03-15T14:23:45+09:00"
```

**Best Practices:**
- Always include timezone offset (`+09:00`, `Z`, etc.)
- Use client's local time with their timezone
- For server-side events, use server's timezone
- Consider clock skew when analyzing event sequences

**Common Formats:**
- Japan Standard Time: `2025-03-15T14:23:45+09:00`
- UTC: `2025-03-15T05:23:45Z`
- US Eastern: `2025-03-15T00:23:45-05:00`

---

### `actor` (required)

**Type:** `object`
**Schema:** `schema/common/actor.schema.json`

Information about the user/actor who triggered the event. **Privacy-aware**: no direct PII.

See [03-actor-context-location.md](./03-actor-context-location.md) for details.

**Example:**
```json
"actor": {
  "actorId": "sha256_a1b2c3d4e5f6",
  "actorType": "anonymous",
  "sessionId": "sess_shibuya_hotel_20250315_142345",
  "preferredLanguage": "en"
}
```

---

### `context` (required)

**Type:** `object`
**Schema:** `schema/common/context.schema.json`

Technical and integration context: which partner, device, channel, etc.

See [03-actor-context-location.md](./03-actor-context-location.md) for details.

**Example:**
```json
"context": {
  "partnerId": "hotel_shibuya_001",
  "integrationId": "hotel_lobby_qr_campaign_v1",
  "channel": "printed_qr",
  "deviceCategory": "mobile"
}
```

---

### `location` (required)

**Type:** `object`
**Schema:** `schema/common/location.schema.json`

Geographic and venue location information.

See [03-actor-context-location.md](./03-actor-context-location.md) for details.

**Example:**
```json
"location": {
  "areaCode": "shibuya",
  "venueId": "venue_shibuya_hotel_001",
  "venueName": "Shibuya Grand Hotel",
  "latitude": 35.6595,
  "longitude": 139.7004,
  "floor": "1F"
}
```

---

### `attribution` (optional)

**Type:** `object`
**Schema:** `schema/common/attribution.schema.json`

Campaign and marketing attribution (UTM-style tracking).

See [04-attribution-and-utm.md](./04-attribution-and-utm.md) for details.

**Example:**
```json
"attribution": {
  "source": "onsite_qr",
  "medium": "flyer",
  "campaign": "spring_2025_shibuya_activities",
  "content": "lobby_stand_01"
}
```

---

### `payload` (required)

**Type:** `object`
**Schema:** Event-type-specific (validated based on `eventType`)

The event-specific data. Structure depends on `eventType`.

See [02-event-types-reference.md](./02-event-types-reference.md) for all payload schemas.

**Example for `qr_scan`:**
```json
"payload": {
  "touchpointId": "qr_shibuya_hotel_lobby_stand_01",
  "scanSurface": "lobby_stand",
  "scanResult": "landing_page"
}
```

---

### `debug` (optional)

**Type:** `object` (allows additional properties)

Optional debugging information. Use for:
- Raw HTTP headers
- Source IP addresses (for geo analysis)
- User agent strings (detailed)
- Request IDs
- Internal system metadata

**Example:**
```json
"debug": {
  "sourceIp": "203.0.113.42",
  "requestId": "req_xyz789",
  "processingTime": 45
}
```

**Note:** The `debug` object is not strictly validated—use it for operational data that doesn't fit elsewhere.

---

## Complete Example

Here's a complete event showing all envelope fields:

```json
{
  "eventId": "550e8400-e29b-41d4-a716-446655440000",
  "eventType": "qr_scan",
  "eventVersion": "1.0.0",
  "occurredAt": "2025-03-15T14:23:45+09:00",
  "actor": {
    "actorId": "sha256_a1b2c3d4e5f6",
    "actorType": "anonymous",
    "sessionId": "sess_shibuya_hotel_20250315_142345",
    "preferredLanguage": "en"
  },
  "context": {
    "partnerId": "hotel_shibuya_001",
    "integrationId": "hotel_lobby_qr_campaign_v1",
    "channel": "printed_qr",
    "deviceCategory": "mobile",
    "userAgent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)"
  },
  "location": {
    "areaCode": "shibuya",
    "venueId": "venue_shibuya_hotel_001",
    "venueName": "Shibuya Grand Hotel",
    "latitude": 35.6595,
    "longitude": 139.7004,
    "floor": "1F"
  },
  "attribution": {
    "source": "onsite_qr",
    "medium": "flyer",
    "campaign": "spring_2025_shibuya_activities"
  },
  "payload": {
    "touchpointId": "qr_shibuya_hotel_lobby_stand_01",
    "scanSurface": "lobby_stand",
    "scanResult": "landing_page"
  },
  "debug": {
    "sourceIp": "203.0.113.42"
  }
}
```

## Validation

The `schema/index.schema.json` file validates:
1. Envelope structure (required fields, types)
2. Common component schemas (actor, context, location, attribution)
3. Event-type-specific payload (using if/then conditionals)

Run validation:
```bash
npx ts-node tools/validate.ts examples/valid/qr-scan-basic.json
```

## Next Steps

- Review specific event types: [02-event-types-reference.md](./02-event-types-reference.md)
- Understand actor/context/location: [03-actor-context-location.md](./03-actor-context-location.md)
- Set up attribution: [04-attribution-and-utm.md](./04-attribution-and-utm.md)
