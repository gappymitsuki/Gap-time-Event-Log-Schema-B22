# Gap-time Event Log Schema – Overview

## Purpose / 目的

**EN:** This repository defines a unified event log schema for gap-time related user behavior across all Gappy partners (hotels, DMOs, malls, OTAs, tourist info centers, etc.). By standardizing how events are logged—QR scans, activity views, saves, bookings, and more—Gappy enables consistent cross-partner analytics and insights.

**JP:** 本リポジトリは、パートナー横断でGap-time関連イベント（QRスキャン・閲覧・保存・予約など）を同じ形式で記録するための標準スキーマを定義します。これにより、パートナー間で一貫した分析とインサイトを可能にします。

## What is Gap-time?

**Gap-time** refers to the short periods of free time travelers have between major activities—waiting for a train, before a hotel check-in, between meetings, or during layovers. Gappy helps travelers discover and book activities that perfectly fit these time gaps.

## Why a Unified Event Schema?

Different partners have different tracking systems, making it difficult to:
- Compare QR placement performance across facilities
- Analyze "Scan → View → Save → Book" funnels consistently
- Understand traveler behavior patterns across different touchpoints
- Measure campaign effectiveness across partners

This schema solves these problems by providing:
- **Single canonical format** for all gap-time events
- **Partner-agnostic** design that works for hotels, DMOs, malls, etc.
- **Privacy-aware** structure (no PII required)
- **Attribution-ready** for campaign tracking
- **Warehouse-friendly** for BigQuery, Snowflake, etc.

## Who Should Use This?

This schema is designed for:
- **Data Engineers** implementing event tracking for partners
- **Analytics Teams** building cross-partner dashboards and reports
- **Partner Tech Teams** integrating Gappy widgets, QR campaigns, or kiosks
- **Product Managers** defining tracking requirements for new features

## What's in This Repository?

```
schema/              # JSON Schema definitions (Draft 2020-12)
  ├── event-envelope.schema.json
  ├── index.schema.json
  ├── common/        # Reusable components (actor, context, location, etc.)
  └── event-types/   # Event-specific payloads (qr-scan, activity-view, etc.)

examples/            # Valid and invalid event examples
  ├── valid/         # Realistic examples for each event type
  └── invalid/       # Common error cases for testing

tools/               # Validation CLI using ajv
  ├── validate.ts    # TypeScript validation script
  └── sample-validation.sh

docs/                # This documentation
  ├── 00-overview.md
  ├── 01-core-event-envelope.md
  ├── 02-event-types-reference.md
  ├── 03-actor-context-location.md
  ├── 04-attribution-and-utm.md
  ├── 05-validation-guide.md
  ├── 06-warehouse-and-analytics-examples.md
  └── 07-mapping-from-existing-trackers.md
```

## Quick Start

```bash
# Clone the repository
git clone <repository-url>
cd gappy-gaptime-event-log-schema

# Install dependencies
npm install

# Validate an example event
npx ts-node tools/validate.ts examples/valid/qr-scan-basic.json

# Validate all valid examples
npm run test
```

## Core Concepts

### Event Envelope
Every event follows the same top-level structure:
- `eventId`: Unique identifier
- `eventType`: Type of event (qr_scan, activity_view, etc.)
- `occurredAt`: ISO 8601 timestamp with timezone
- `actor`: Who performed the action (anonymized)
- `context`: Technical context (partner, device, channel)
- `location`: Where the action occurred
- `payload`: Event-specific data

### Event Types
The schema defines 8 core event types:
- `qr_scan`: Physical QR code scans
- `activity_view`: Activity detail views
- `activity_save`: Saving/favoriting activities
- `booking_start`: Beginning booking flow
- `booking_complete`: Successful booking
- `booking_cancel`: Booking cancellation
- `session_start`: Session beginning
- `session_end`: Session termination

## Design Principles

1. **Privacy First**: No PII in events. Users identified by hashed/pseudonymous IDs
2. **Partner Agnostic**: Same schema works for all partner types
3. **Time & Space Aware**: Every event has timestamp and location
4. **Attribution Ready**: Built-in support for UTM and campaign tracking
5. **Extensible**: Additional fields can be added to `debug` object
6. **Warehouse Friendly**: Designed for columnar storage and SQL analysis

## Next Steps

- Read [01-core-event-envelope.md](./01-core-event-envelope.md) for detailed envelope structure
- See [02-event-types-reference.md](./02-event-types-reference.md) for all event types
- Check [05-validation-guide.md](./05-validation-guide.md) to validate your events
- Review [06-warehouse-and-analytics-examples.md](./06-warehouse-and-analytics-examples.md) for query examples

## Support

For questions or issues:
1. Check the documentation in `docs/`
2. Review examples in `examples/`
3. Open an issue in this repository
4. Contact the Gappy data team

---

**Version:** 1.0.0
**Last Updated:** 2025-03-15
