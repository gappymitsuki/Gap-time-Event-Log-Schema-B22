# Gap-time Event Log Schema

> **Unified event tracking standard for gap-time activities across Gappy partners**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![JSON Schema](https://img.shields.io/badge/JSON%20Schema-2020--12-green.svg)](https://json-schema.org/)

## 🎯 Purpose / 目的

**EN:** This repository defines a unified event log schema for gap-time related user behavior across all Gappy partners (hotels, DMOs, malls, OTAs, tourist info centers, etc.). By standardizing how events are logged—QR scans, activity views, saves, bookings, and more—Gappy enables consistent cross-partner analytics and insights.

**JP:** 本リポジトリは、パートナー横断でGap-time関連イベント（QRスキャン・閲覧・保存・予約など）を同じ形式で記録するための標準スキーマを定義します。これにより、パートナー間で一貫した分析とインサイトを可能にします。

---

## 🚀 Quick Start

```bash
# Clone the repository
git clone https://github.com/gappy/gaptime-event-log-schema.git
cd gaptime-event-log-schema

# Install dependencies
npm install

# Validate an example event
npx ts-node tools/validate.ts examples/valid/qr-scan-basic.json

# Run all example validations
npm test
```

**Expected output:**
```
📚 Loading schemas...
✓ Loaded schema: event-envelope.schema.json
✓ Loaded schema: actor.schema.json
...
🔍 Validating events...
✅ Valid event [qr_scan] 550e8400...

📊 Validation Summary:
   Total events: 1
   ✅ Valid: 1
   ❌ Invalid: 0
```

---

## 📚 What is Gap-time?

**Gap-time** refers to the short periods of free time travelers have between major activities:
- ⏰ Waiting for a train or bus
- 🏨 Before hotel check-in
- 🍽️ Between meetings or meals
- ✈️ During airport layovers
- 🎭 Before show/event start times

**Gappy** helps travelers discover and book activities that perfectly fit these time gaps, turning waiting time into memorable experiences.

---

## 🎯 Why This Schema?

### The Problem
Different partners use different tracking systems, making it difficult to:
- 📊 Compare QR placement performance across facilities
- 🔄 Analyze "Scan → View → Save → Book" funnels consistently
- 🗺️ Understand traveler behavior patterns across touchpoints
- 📈 Measure campaign effectiveness across partners
- 💰 Calculate true ROI and attribution

### The Solution
This schema provides:
- ✅ **Single canonical format** for all gap-time events
- 🤝 **Partner-agnostic** design (works for hotels, DMOs, malls, etc.)
- 🔒 **Privacy-aware** structure (no PII required)
- 🎯 **Attribution-ready** for campaign tracking
- 🗄️ **Warehouse-friendly** for BigQuery, Snowflake, etc.
- 🔧 **Extensible** for future event types

---

## 📂 Repository Structure

```
gappy-gaptime-event-log-schema/
│
├── README.md                    # This file
├── package.json                 # Node.js dependencies
├── tsconfig.json               # TypeScript configuration
│
├── schema/                     # JSON Schema definitions
│   ├── event-envelope.schema.json      # Core event envelope
│   ├── index.schema.json               # Root validator with if/then
│   │
│   ├── common/                         # Reusable components
│   │   ├── actor.schema.json           # User/actor (privacy-aware)
│   │   ├── context.schema.json         # Technical context
│   │   ├── location.schema.json        # Geographic info
│   │   ├── attribution.schema.json     # Campaign tracking
│   │   └── activity-ref.schema.json    # Activity reference
│   │
│   └── event-types/                    # Event-specific payloads
│       ├── qr-scan.schema.json
│       ├── activity-view.schema.json
│       ├── activity-save.schema.json
│       ├── booking-start.schema.json
│       ├── booking-complete.schema.json
│       ├── booking-cancel.schema.json
│       ├── session-start.schema.json
│       └── session-end.schema.json
│
├── examples/                   # Example events
│   ├── valid/                  # Valid event examples
│   │   ├── qr-scan-basic.json
│   │   ├── activity-view-web-widget.json
│   │   ├── activity-save-mobile.json
│   │   ├── booking-start-web.json
│   │   ├── booking-complete-web.json
│   │   └── session-start-kiosk.json
│   │
│   └── invalid/                # Invalid examples (for testing)
│       ├── missing-required-fields.json
│       ├── wrong-types.json
│       └── unknown-event-type.json
│
├── tools/                      # Validation and utilities
│   ├── validate.ts             # TypeScript validation CLI
│   └── sample-validation.sh    # Example usage script
│
├── docs/                       # Comprehensive documentation
│   ├── 00-overview.md
│   ├── 01-core-event-envelope.md
│   ├── 02-event-types-reference.md
│   ├── 03-actor-context-location.md
│   ├── 04-attribution-and-utm.md
│   ├── 05-validation-guide.md
│   ├── 06-warehouse-and-analytics-examples.md
│   └── 07-mapping-from-existing-trackers.md
│
└── diagrams/                   # Visual documentation
    └── event-model.md          # ASCII diagrams of schema
```

---

## 📋 Event Types

The schema defines **8 core event types** for the complete user journey:

| Event Type | Description | When to Fire | Key Fields |
|------------|-------------|--------------|------------|
| **`qr_scan`** | Physical QR code scan | User scans Gappy QR at touchpoint | `touchpointId`, `scanSurface` |
| **`activity_view`** | Activity detail view | User views activity card/page | `activity`, `viewSource` |
| **`activity_save`** | Save/favorite activity | User adds to wishlist/trip plan | `activity`, `saveListType` |
| **`booking_start`** | Begin booking flow | User clicks "Book Now" | `bookingFlowId`, `activity` |
| **`booking_complete`** | Successful booking | Booking confirmed/paid | `bookingId`, `totalPrice` |
| **`booking_cancel`** | Booking cancelled | User/system cancels booking | `bookingId`, `cancelReason` |
| **`session_start`** | Session begins | User opens app/widget | `sessionId`, `entryPoint` |
| **`session_end`** | Session ends | User closes/times out | `sessionId`, `reason` |

---

## 🏗️ Core Architecture

### Event Envelope Structure

Every event follows the same top-level structure:

```json
{
  "eventId": "550e8400-e29b-41d4-a716-446655440000",
  "eventType": "qr_scan",
  "eventVersion": "1.0.0",
  "occurredAt": "2025-03-15T14:23:45+09:00",

  "actor": {
    "actorId": "sha256_a1b2c3d4e5f6",
    "actorType": "anonymous",
    "sessionId": "sess_001",
    "preferredLanguage": "en"
  },

  "context": {
    "partnerId": "hotel_shibuya_001",
    "integrationId": "hotel_lobby_qr_v1",
    "channel": "printed_qr",
    "deviceCategory": "mobile"
  },

  "location": {
    "areaCode": "shibuya",
    "venueId": "venue_shibuya_hotel_001",
    "latitude": 35.6595,
    "longitude": 139.7004
  },

  "attribution": {
    "source": "onsite_qr",
    "medium": "flyer",
    "campaign": "spring_2025_shibuya"
  },

  "payload": {
    // Event-type-specific fields
  }
}
```

See [docs/01-core-event-envelope.md](docs/01-core-event-envelope.md) for detailed field descriptions.

---

## 🔍 Validation

### Command Line

```bash
# Single event
npx ts-node tools/validate.ts examples/valid/qr-scan-basic.json

# Multiple events (NDJSON)
npx ts-node tools/validate.ts logs/events.ndjson

# Force NDJSON format
npx ts-node tools/validate.ts logs/events.log --ndjson
```

### In Your Application

**TypeScript/JavaScript:**
```typescript
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import indexSchema from './schema/index.schema.json';

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);

// Load all schemas...
const validate = ajv.compile(indexSchema);

if (validate(event)) {
  // ✅ Event is valid
  sendToWarehouse(event);
} else {
  // ❌ Validation failed
  console.error(validate.errors);
}
```

**Python:**
```python
import json
import jsonschema

with open('schema/index.schema.json') as f:
    schema = json.load(f)

try:
    jsonschema.validate(instance=event, schema=schema)
    print("✅ Valid event")
except jsonschema.exceptions.ValidationError as err:
    print(f"❌ {err.message}")
```

See [docs/05-validation-guide.md](docs/05-validation-guide.md) for comprehensive validation documentation.

---

## 📊 Analytics Examples

### Scan-to-Booking Funnel

```sql
WITH user_journey AS (
  SELECT
    actor.actorId,
    COUNTIF(eventType = 'qr_scan') AS scans,
    COUNTIF(eventType = 'activity_view') AS views,
    COUNTIF(eventType = 'booking_complete') AS bookings
  FROM `gappy.events.gap_time_events`
  WHERE DATE(occurredAt) >= CURRENT_DATE - 7
  GROUP BY 1
)
SELECT
  COUNT(*) AS total_users,
  COUNTIF(scans > 0) AS users_scanned,
  COUNTIF(views > 0) AS users_viewed,
  COUNTIF(bookings > 0) AS users_booked,
  ROUND(COUNTIF(bookings > 0) / COUNTIF(scans > 0) * 100, 2) AS scan_to_book_pct
FROM user_journey;
```

### Campaign Attribution

```sql
SELECT
  attribution.campaign,
  attribution.source,
  COUNT(DISTINCT actor.actorId) AS unique_users,
  COUNTIF(eventType = 'booking_complete') AS bookings,
  SUM(CAST(JSON_VALUE(payload, '$.totalPrice') AS FLOAT64)) AS revenue
FROM `gappy.events.gap_time_events`
WHERE attribution.campaign IS NOT NULL
GROUP BY 1, 2
ORDER BY revenue DESC;
```

See [docs/06-warehouse-and-analytics-examples.md](docs/06-warehouse-and-analytics-examples.md) for 10+ ready-to-use query templates.

---

## 🔄 Migration from Existing Systems

### Google Analytics 4

```javascript
// GA4 event
gtag('event', 'view_item', {
  item_id: 'act_shibuya_teamlab_01',
  value: 3500
});

// Maps to Gap-time event
{
  "eventType": "activity_view",
  "payload": {
    "activity": {
      "activityId": "act_shibuya_teamlab_01"
    }
  }
}
```

### Custom Tracker

```python
# Migration script
def map_legacy_to_gappy(legacy_event):
    return {
        'eventId': generate_uuid(),
        'eventType': map_event_type(legacy_event['type']),
        'occurredAt': convert_timestamp(legacy_event['ts']),
        'actor': map_actor(legacy_event['user']),
        'context': map_context(legacy_event),
        'location': map_location(legacy_event),
        'payload': map_payload(legacy_event)
    }
```

See [docs/07-mapping-from-existing-trackers.md](docs/07-mapping-from-existing-trackers.md) for comprehensive migration guides.

---

## 🎨 Design Principles

1. **🔒 Privacy First**
   - No PII in events (emails, names, phone numbers)
   - Hashed/pseudonymous identifiers only
   - GDPR/privacy-law compliant

2. **🤝 Partner Agnostic**
   - Same schema works for all partner types
   - No partner-specific customizations needed
   - Extensible through `debug` object

3. **⏰ Time & Space Aware**
   - Every event has timestamp and location
   - Timezone-aware (ISO 8601 with offset)
   - Area-level geographic tracking

4. **🎯 Attribution Ready**
   - Built-in UTM/campaign tracking
   - Multi-touch attribution support
   - Referrer and source tracking

5. **🗄️ Warehouse Friendly**
   - Designed for columnar storage
   - Partitionable by date
   - Efficient for SQL analytics

6. **🔧 Extensible**
   - Version field for schema evolution
   - Optional `debug` object for custom data
   - Backward-compatible design

---

## 👥 Who Should Use This?

### Data Engineers
- Implement event tracking for partners
- Set up data pipelines and ingestion
- Design warehouse schemas

### Analytics Teams
- Build cross-partner dashboards
- Analyze conversion funnels
- Measure campaign effectiveness

### Partner Tech Teams
- Integrate Gappy widgets
- Deploy QR campaigns
- Track user engagement

### Product Managers
- Define tracking requirements
- Analyze user behavior
- Measure feature success

---

## 📖 Documentation

Comprehensive documentation is available in the `docs/` directory:

| Doc | Description |
|-----|-------------|
| [00-overview.md](docs/00-overview.md) | Repository overview and purpose |
| [01-core-event-envelope.md](docs/01-core-event-envelope.md) | Event envelope structure and fields |
| [02-event-types-reference.md](docs/02-event-types-reference.md) | All 8 event types with examples |
| [03-actor-context-location.md](docs/03-actor-context-location.md) | Actor, context, and location schemas |
| [04-attribution-and-utm.md](docs/04-attribution-and-utm.md) | Campaign and UTM tracking |
| [05-validation-guide.md](docs/05-validation-guide.md) | How to validate events |
| [06-warehouse-and-analytics-examples.md](docs/06-warehouse-and-analytics-examples.md) | SQL queries and dashboards |
| [07-mapping-from-existing-trackers.md](docs/07-mapping-from-existing-trackers.md) | Migration from GA4, custom trackers |

**Visual diagrams:** [diagrams/event-model.md](diagrams/event-model.md)

---

## 🛠️ Development

### Prerequisites

- Node.js 18+
- npm or yarn

### Setup

```bash
# Install dependencies
npm install

# Run TypeScript type checking
npm run lint

# Validate all examples
npm test
```

### Adding New Event Types

1. Create schema in `schema/event-types/your-event.schema.json`
2. Add to `eventType` enum in `event-envelope.schema.json`
3. Add if/then clause in `index.schema.json`
4. Create valid example in `examples/valid/`
5. Update documentation in `docs/02-event-types-reference.md`
6. Validate with `npm test`

---

## 🤝 Contributing

We welcome contributions! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/new-event-type`)
3. Make your changes
4. Validate all schemas (`npm test`)
5. Update documentation
6. Submit a pull request

### Guidelines

- Follow existing schema patterns
- Maintain backward compatibility
- Add examples for new event types
- Update relevant documentation
- Ensure all tests pass

---

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

---

## 🙋 Support

### Questions or Issues?

1. **Check the documentation** in `docs/`
2. **Review examples** in `examples/`
3. **Open an issue** on GitHub
4. **Contact** the Gappy data team

### Common Issues

**Q: My event won't validate**
- A: Check [docs/05-validation-guide.md](docs/05-validation-guide.md) for common errors

**Q: How do I map from Google Analytics?**
- A: See [docs/07-mapping-from-existing-trackers.md](docs/07-mapping-from-existing-trackers.md)

**Q: What queries can I run?**
- A: See [docs/06-warehouse-and-analytics-examples.md](docs/06-warehouse-and-analytics-examples.md)

---

## 🎯 Roadmap

### Version 1.0 (Current)
- ✅ Core 8 event types
- ✅ JSON Schema validation
- ✅ TypeScript validation tool
- ✅ Comprehensive documentation
- ✅ Example events

### Version 1.1 (Planned)
- 🔲 Additional event types (reviews, ratings)
- 🔲 GraphQL schema generation
- 🔲 Protobuf schema for streaming
- 🔲 OpenAPI spec for ingestion API
- 🔲 Python validation library

### Version 2.0 (Future)
- 🔲 Real-time event validation service
- 🔲 Event replay and debugging tools
- 🔲 Automated dashboard generation
- 🔲 ML-ready feature extraction

---

## 📊 Schema Stats

- **Event Types:** 8
- **Common Schemas:** 5
- **Total Fields:** 50+
- **Example Events:** 9
- **Documentation Pages:** 8
- **JSON Schema Version:** Draft 2020-12

---

## 🌟 Acknowledgments

Created with ❤️ by the Gappy Data Team

Special thanks to:
- All partner organizations providing feedback
- The JSON Schema community
- Contributors and early adopters

---

**Version:** 1.0.0
**Last Updated:** 2025-03-15
**Maintained by:** Gappy Engineering Team
