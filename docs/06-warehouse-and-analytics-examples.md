# Warehouse and Analytics Examples

## Overview

This document provides example SQL queries and analytics patterns for Gap-time events stored in a data warehouse. Examples use **BigQuery** syntax but can be adapted for Snowflake, Redshift, or other warehouses.

---

## Data Warehouse Setup

### Recommended Table Structure

```sql
CREATE TABLE `gappy.events.gap_time_events` (
  -- Envelope fields
  eventId STRING NOT NULL,
  eventType STRING NOT NULL,
  eventVersion STRING NOT NULL,
  occurredAt TIMESTAMP NOT NULL,

  -- Nested objects (STRUCT)
  actor STRUCT<
    actorId STRING,
    actorType STRING,
    sessionId STRING,
    deviceId STRING,
    preferredLanguage STRING
  >,

  context STRUCT<
    partnerId STRING,
    integrationId STRING,
    channel STRING,
    deviceCategory STRING,
    userAgent STRING,
    appVersion STRING,
    widgetType STRING,
    experimentVariant STRING
  >,

  location STRUCT<
    areaCode STRING,
    venueId STRING,
    venueName STRING,
    latitude FLOAT64,
    longitude FLOAT64,
    floor STRING
  >,

  attribution STRUCT<
    source STRING,
    medium STRING,
    campaign STRING,
    content STRING,
    term STRING,
    referrerUrl STRING,
    utmParams STRING  -- JSON string for flexibility
  >,

  -- Payload as JSON (event-type-specific)
  payload JSON,

  -- Debug as JSON (optional)
  debug JSON
)
PARTITION BY DATE(occurredAt)
CLUSTER BY eventType, context.partnerId, location.areaCode;
```

### Ingestion from NDJSON

```bash
# Upload NDJSON to BigQuery
bq load \
  --source_format=NEWLINE_DELIMITED_JSON \
  --schema_update_option=ALLOW_FIELD_ADDITION \
  gappy.events.gap_time_events \
  gs://gappy-events/2025/03/15/*.ndjson
```

---

## Core Analytics Queries

### 1. QR Scan Performance by Touchpoint

**Question:** Which QR touchpoints drive the most engagement?

```sql
SELECT
  JSON_VALUE(payload, '$.touchpointId') AS touchpoint_id,
  JSON_VALUE(payload, '$.scanSurface') AS scan_surface,
  location.areaCode AS area,
  context.partnerId AS partner,
  COUNT(DISTINCT actor.actorId) AS unique_scanners,
  COUNT(*) AS total_scans
FROM `gappy.events.gap_time_events`
WHERE eventType = 'qr_scan'
  AND DATE(occurredAt) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
GROUP BY 1, 2, 3, 4
ORDER BY unique_scanners DESC
LIMIT 20;
```

---

### 2. Scan → View → Save → Book Funnel

**Question:** What's the conversion funnel from QR scan to booking?

```sql
WITH user_journey AS (
  SELECT
    actor.actorId,
    actor.sessionId,
    COUNTIF(eventType = 'qr_scan') AS scans,
    COUNTIF(eventType = 'activity_view') AS views,
    COUNTIF(eventType = 'activity_save') AS saves,
    COUNTIF(eventType = 'booking_start') AS booking_starts,
    COUNTIF(eventType = 'booking_complete') AS bookings
  FROM `gappy.events.gap_time_events`
  WHERE DATE(occurredAt) >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)
  GROUP BY 1, 2
)

SELECT
  COUNT(DISTINCT actorId) AS total_users,
  COUNT(DISTINCT IF(scans > 0, actorId, NULL)) AS users_scanned,
  COUNT(DISTINCT IF(views > 0, actorId, NULL)) AS users_viewed,
  COUNT(DISTINCT IF(saves > 0, actorId, NULL)) AS users_saved,
  COUNT(DISTINCT IF(bookings > 0, actorId, NULL)) AS users_booked,

  -- Conversion rates
  ROUND(COUNT(DISTINCT IF(views > 0, actorId, NULL)) /
        COUNT(DISTINCT IF(scans > 0, actorId, NULL)) * 100, 2) AS scan_to_view_pct,
  ROUND(COUNT(DISTINCT IF(saves > 0, actorId, NULL)) /
        COUNT(DISTINCT IF(views > 0, actorId, NULL)) * 100, 2) AS view_to_save_pct,
  ROUND(COUNT(DISTINCT IF(bookings > 0, actorId, NULL)) /
        COUNT(DISTINCT IF(saves > 0, actorId, NULL)) * 100, 2) AS save_to_book_pct
FROM user_journey;
```

**Output Example:**
```
total_users | users_scanned | users_viewed | users_saved | users_booked | scan_to_view_pct | view_to_save_pct | save_to_book_pct
------------|---------------|--------------|-------------|--------------|------------------|------------------|------------------
5000        | 1200          | 900          | 300         | 75           | 75.00            | 33.33            | 25.00
```

---

### 3. Activity Popularity by View Count

**Question:** Which activities are most viewed?

```sql
SELECT
  JSON_VALUE(payload, '$.activity.activityId') AS activity_id,
  COUNT(DISTINCT actor.actorId) AS unique_viewers,
  COUNT(*) AS total_views,
  AVG(CAST(JSON_VALUE(payload, '$.timeOnViewMs') AS INT64)) / 1000 AS avg_view_time_sec
FROM `gappy.events.gap_time_events`
WHERE eventType = 'activity_view'
  AND DATE(occurredAt) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
GROUP BY 1
HAVING unique_viewers >= 10
ORDER BY unique_viewers DESC
LIMIT 20;
```

---

### 4. Booking Revenue by Partner

**Question:** Which partners drive the most booking revenue?

```sql
SELECT
  context.partnerId AS partner_id,
  location.areaCode AS area,
  COUNT(DISTINCT eventId) AS total_bookings,
  SUM(CAST(JSON_VALUE(payload, '$.totalPrice') AS FLOAT64)) AS total_revenue,
  AVG(CAST(JSON_VALUE(payload, '$.totalPrice') AS FLOAT64)) AS avg_booking_value
FROM `gappy.events.gap_time_events`
WHERE eventType = 'booking_complete'
  AND DATE(occurredAt) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
GROUP BY 1, 2
ORDER BY total_revenue DESC;
```

---

### 5. Campaign Attribution (First-Touch)

**Question:** Which campaigns drive the most bookings (first-touch attribution)?

```sql
WITH first_touch AS (
  SELECT
    actor.actorId,
    FIRST_VALUE(attribution.campaign) OVER (
      PARTITION BY actor.actorId
      ORDER BY occurredAt
    ) AS first_campaign,
    FIRST_VALUE(attribution.source) OVER (
      PARTITION BY actor.actorId
      ORDER BY occurredAt
    ) AS first_source,
    FIRST_VALUE(attribution.medium) OVER (
      PARTITION BY actor.actorId
      ORDER BY occurredAt
    ) AS first_medium
  FROM `gappy.events.gap_time_events`
  WHERE attribution.campaign IS NOT NULL
),

bookings AS (
  SELECT
    actor.actorId,
    COUNT(*) AS booking_count,
    SUM(CAST(JSON_VALUE(payload, '$.totalPrice') AS FLOAT64)) AS revenue
  FROM `gappy.events.gap_time_events`
  WHERE eventType = 'booking_complete'
  GROUP BY 1
)

SELECT
  ft.first_campaign AS campaign,
  ft.first_source AS source,
  ft.first_medium AS medium,
  COUNT(DISTINCT ft.actorId) AS total_users,
  COUNT(DISTINCT b.actorId) AS users_who_booked,
  COALESCE(SUM(b.booking_count), 0) AS total_bookings,
  COALESCE(SUM(b.revenue), 0) AS total_revenue,
  ROUND(COUNT(DISTINCT b.actorId) / COUNT(DISTINCT ft.actorId) * 100, 2) AS conversion_rate
FROM first_touch ft
LEFT JOIN bookings b USING (actorId)
GROUP BY 1, 2, 3
ORDER BY total_revenue DESC;
```

---

### 6. Gap-Time Slot Analysis

**Question:** What gap-time durations do users most commonly search for?

```sql
SELECT
  CAST(JSON_VALUE(payload, '$.activity.gapTimeSlotMinutes') AS INT64) AS gap_minutes,
  CASE
    WHEN CAST(JSON_VALUE(payload, '$.activity.gapTimeSlotMinutes') AS INT64) <= 30 THEN '0-30 min'
    WHEN CAST(JSON_VALUE(payload, '$.activity.gapTimeSlotMinutes') AS INT64) <= 60 THEN '31-60 min'
    WHEN CAST(JSON_VALUE(payload, '$.activity.gapTimeSlotMinutes') AS INT64) <= 90 THEN '61-90 min'
    WHEN CAST(JSON_VALUE(payload, '$.activity.gapTimeSlotMinutes') AS INT64) <= 120 THEN '91-120 min'
    ELSE '120+ min'
  END AS gap_bucket,
  COUNT(DISTINCT actor.actorId) AS unique_users,
  COUNT(*) AS total_views
FROM `gappy.events.gap_time_events`
WHERE eventType IN ('activity_view', 'activity_save')
  AND JSON_VALUE(payload, '$.activity.gapTimeSlotMinutes') IS NOT NULL
GROUP BY 1, 2
ORDER BY 1;
```

---

### 7. Session Analysis

**Question:** What's the average session duration and engagement?

```sql
WITH session_metrics AS (
  SELECT
    actor.sessionId,
    actor.actorId,
    MIN(occurredAt) AS session_start,
    MAX(occurredAt) AS session_end,
    TIMESTAMP_DIFF(MAX(occurredAt), MIN(occurredAt), SECOND) AS duration_sec,
    COUNT(DISTINCT eventId) AS event_count,
    COUNTIF(eventType = 'activity_view') AS views,
    COUNTIF(eventType = 'activity_save') AS saves,
    COUNTIF(eventType = 'booking_complete') AS bookings
  FROM `gappy.events.gap_time_events`
  WHERE DATE(occurredAt) >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)
    AND actor.sessionId IS NOT NULL
  GROUP BY 1, 2
)

SELECT
  COUNT(DISTINCT sessionId) AS total_sessions,
  COUNT(DISTINCT actorId) AS unique_users,
  ROUND(AVG(duration_sec), 1) AS avg_duration_sec,
  ROUND(AVG(event_count), 1) AS avg_events_per_session,
  ROUND(AVG(views), 1) AS avg_views_per_session,
  COUNT(DISTINCT IF(bookings > 0, sessionId, NULL)) AS sessions_with_booking,
  ROUND(COUNT(DISTINCT IF(bookings > 0, sessionId, NULL)) /
        COUNT(DISTINCT sessionId) * 100, 2) AS booking_session_rate
FROM session_metrics;
```

---

### 8. Hourly Activity Pattern

**Question:** When are users most active?

```sql
SELECT
  EXTRACT(HOUR FROM occurredAt AT TIME ZONE 'Asia/Tokyo') AS hour_jst,
  EXTRACT(DAYOFWEEK FROM occurredAt AT TIME ZONE 'Asia/Tokyo') AS day_of_week,  -- 1=Sunday
  eventType,
  COUNT(DISTINCT actor.actorId) AS unique_users,
  COUNT(*) AS event_count
FROM `gappy.events.gap_time_events`
WHERE DATE(occurredAt) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
GROUP BY 1, 2, 3
ORDER BY 2, 1, 3;
```

---

### 9. Area-Level Performance

**Question:** Which areas drive the most engagement and bookings?

```sql
SELECT
  location.areaCode AS area,
  COUNT(DISTINCT actor.actorId) AS unique_visitors,
  COUNTIF(eventType = 'qr_scan') AS qr_scans,
  COUNTIF(eventType = 'activity_view') AS activity_views,
  COUNTIF(eventType = 'booking_complete') AS bookings,
  SUM(IF(eventType = 'booking_complete',
         CAST(JSON_VALUE(payload, '$.totalPrice') AS FLOAT64), 0)) AS revenue,
  ROUND(COUNTIF(eventType = 'booking_complete') /
        COUNT(DISTINCT actor.actorId) * 100, 2) AS visitor_to_booking_pct
FROM `gappy.events.gap_time_events`
WHERE DATE(occurredAt) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
GROUP BY 1
ORDER BY bookings DESC;
```

---

### 10. Booking Cancellation Analysis

**Question:** Why are bookings cancelled?

```sql
SELECT
  JSON_VALUE(payload, '$.cancelSource') AS cancel_source,
  JSON_VALUE(payload, '$.cancelReason') AS cancel_reason,
  location.areaCode AS area,
  COUNT(*) AS cancellation_count,
  COUNT(DISTINCT JSON_VALUE(payload, '$.bookingId')) AS unique_bookings_cancelled
FROM `gappy.events.gap_time_events`
WHERE eventType = 'booking_cancel'
  AND DATE(occurredAt) >= DATE_SUB(CURRENT_DATE(), INTERVAL 90 DAY)
GROUP BY 1, 2, 3
ORDER BY cancellation_count DESC;
```

---

## Dashboard Examples

### Key Metrics Dashboard (Daily)

```sql
-- Daily KPIs
SELECT
  DATE(occurredAt) AS event_date,

  -- Engagement metrics
  COUNT(DISTINCT actor.actorId) AS daily_active_users,
  COUNT(DISTINCT IF(eventType = 'qr_scan', actor.actorId, NULL)) AS qr_scanners,
  COUNT(DISTINCT IF(eventType = 'activity_view', actor.actorId, NULL)) AS activity_viewers,

  -- Conversion metrics
  COUNTIF(eventType = 'booking_complete') AS bookings,
  SUM(IF(eventType = 'booking_complete',
         CAST(JSON_VALUE(payload, '$.totalPrice') AS FLOAT64), 0)) AS revenue,

  -- Average values
  AVG(IF(eventType = 'booking_complete',
         CAST(JSON_VALUE(payload, '$.totalPrice') AS FLOAT64), NULL)) AS avg_booking_value

FROM `gappy.events.gap_time_events`
WHERE DATE(occurredAt) >= DATE_SUB(CURRENT_DATE(), INTERVAL 90 DAY)
GROUP BY 1
ORDER BY 1 DESC;
```

### Partner Performance Dashboard

```sql
SELECT
  context.partnerId AS partner,
  location.areaCode AS area,

  -- Engagement
  COUNT(DISTINCT actor.actorId) AS unique_visitors,
  COUNTIF(eventType = 'qr_scan') AS qr_scans,
  COUNTIF(eventType = 'activity_view') AS activity_views,
  COUNTIF(eventType = 'activity_save') AS activity_saves,

  -- Conversion
  COUNTIF(eventType = 'booking_complete') AS bookings,
  SUM(IF(eventType = 'booking_complete',
         CAST(JSON_VALUE(payload, '$.totalPrice') AS FLOAT64), 0)) AS revenue,

  -- Rates
  ROUND(COUNTIF(eventType = 'activity_view') / NULLIF(COUNTIF(eventType = 'qr_scan'), 0) * 100, 1) AS scan_to_view_rate,
  ROUND(COUNTIF(eventType = 'booking_complete') / NULLIF(COUNT(DISTINCT actor.actorId), 0) * 100, 2) AS visitor_conversion_rate

FROM `gappy.events.gap_time_events`
WHERE DATE(occurredAt) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
GROUP BY 1, 2
ORDER BY revenue DESC;
```

---

## Advanced Analytics

### Cohort Analysis (Weekly Retention)

```sql
WITH first_seen AS (
  SELECT
    actor.actorId,
    DATE_TRUNC(MIN(DATE(occurredAt)), WEEK) AS cohort_week
  FROM `gappy.events.gap_time_events`
  GROUP BY 1
),

user_activity AS (
  SELECT
    actor.actorId,
    DATE_TRUNC(DATE(occurredAt), WEEK) AS activity_week
  FROM `gappy.events.gap_time_events`
  GROUP BY 1, 2
)

SELECT
  fs.cohort_week,
  COUNT(DISTINCT fs.actorId) AS cohort_size,
  DATE_DIFF(ua.activity_week, fs.cohort_week, WEEK) AS weeks_since_first,
  COUNT(DISTINCT ua.actorId) AS active_users,
  ROUND(COUNT(DISTINCT ua.actorId) / COUNT(DISTINCT fs.actorId) * 100, 1) AS retention_pct
FROM first_seen fs
LEFT JOIN user_activity ua ON fs.actorId = ua.actorId
GROUP BY 1, 3
HAVING weeks_since_first <= 12
ORDER BY 1 DESC, 3;
```

---

## Export for Visualization Tools

### Export to CSV for Tableau/PowerBI

```bash
# BigQuery export to GCS
bq extract \
  --destination_format=CSV \
  --compression=GZIP \
  'gappy.analytics.daily_metrics' \
  'gs://gappy-exports/daily-metrics-*.csv.gz'
```

### Create Materialized Views

```sql
-- Daily aggregated metrics (for faster dashboards)
CREATE MATERIALIZED VIEW `gappy.analytics.daily_partner_metrics`
PARTITION BY event_date
AS
SELECT
  DATE(occurredAt) AS event_date,
  context.partnerId AS partner_id,
  location.areaCode AS area_code,
  eventType AS event_type,
  COUNT(DISTINCT actor.actorId) AS unique_users,
  COUNT(*) AS event_count
FROM `gappy.events.gap_time_events`
GROUP BY 1, 2, 3, 4;
```

---

## Next Steps

- Map existing trackers: [07-mapping-from-existing-trackers.md](./07-mapping-from-existing-trackers.md)
- Review example events: `examples/valid/`
- Set up your warehouse ingestion pipeline
- Create dashboards using these query templates
