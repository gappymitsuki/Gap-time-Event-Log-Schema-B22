# Attribution and UTM Tracking

## Overview

The `attribution` object (optional) provides campaign and marketing attribution tracking using UTM-style parameters. This enables analysis of:
- Campaign effectiveness
- Traffic source performance
- Marketing ROI
- Channel attribution

**Schema File:** `schema/common/attribution.schema.json`

---

## Attribution Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `source` | string | No | Traffic source (e.g., `facebook`, `google`, `onsite_qr`) |
| `medium` | string | No | Marketing medium (e.g., `cpc`, `social`, `qr`, `email`) |
| `campaign` | string | No | Campaign name/identifier |
| `content` | string | No | Content/creative variant |
| `term` | string | No | Search keyword or targeting term |
| `referrerUrl` | string | No | HTTP referrer URL |
| `utmParams` | object | No | Additional custom UTM parameters (flexible) |

---

## Field Descriptions

### `source`
**Where the traffic came from**

Common values:
- **Paid channels**: `google`, `facebook`, `instagram`, `tiktok`, `twitter`
- **Organic**: `organic_search`, `direct`
- **Partners**: `partner_website`, `ota_klook`, `ota_viator`
- **Physical**: `onsite_qr`, `printed_flyer`, `airport_kiosk`
- **Email**: `newsletter`, `promotional_email`
- **Internal**: `app_home`, `widget`

Example: `"source": "facebook"`

---

### `medium`
**The marketing/traffic medium**

Common values:
- `cpc`: Cost-per-click (paid search/ads)
- `social`: Social media (organic)
- `email`: Email campaigns
- `qr`: QR code scans
- `flyer`: Physical flyers
- `referral`: Referral traffic
- `organic`: Organic search
- `direct`: Direct traffic
- `display`: Display advertising

Example: `"medium": "cpc"`

---

### `campaign`
**Campaign name or identifier**

Use descriptive, consistent naming:
- Include date/season: `spring_2025`, `golden_week_2025`
- Include target: `tokyo_activities`, `osaka_food_tours`
- Include channel: `fb_carousel`, `google_search`

Examples:
- `"campaign": "spring_2025_shibuya_activities"`
- `"campaign": "golden_week_osaka_family"`
- `"campaign": "narita_airport_welcome"`

---

### `content`
**Content or creative variant** (for A/B testing)

Use to differentiate:
- Ad creatives: `carousel_01`, `video_teaser`, `static_image_a`
- QR placements: `lobby_stand_01`, `room_tent_02`
- Email variants: `personalized`, `generic`, `vip_offer`

Example: `"content": "lobby_stand_01"`

---

### `term`
**Search keyword or targeting term**

Primarily for paid search campaigns:
- `"term": "tokyo activities"`
- `"term": "things to do osaka"`
- `"term": "shibuya restaurants"`

---

### `referrerUrl`
**HTTP referrer URL**

The full URL that referred the user:
```json
"referrerUrl": "https://hotel-shibuya.example.com/activities?promo=spring"
```

Useful for:
- Partner referral tracking
- Landing page analysis
- Cross-site journey mapping

---

### `utmParams`
**Additional custom parameters** (flexible object)

For campaign-specific parameters not covered above:
```json
"utmParams": {
  "utm_placement": "sidebar",
  "utm_audience": "international_travelers",
  "custom_partner_id": "partner_xyz_001"
}
```

The `utmParams` object allows additional properties for extensibility.

---

## Common Attribution Patterns

### 1. QR Code Scan (Physical Touchpoint)

```json
"attribution": {
  "source": "onsite_qr",
  "medium": "flyer",
  "campaign": "spring_2025_shibuya_activities",
  "content": "lobby_stand_01"
}
```

**Use Case:** Hotel distributes flyers with QR codes in lobby. Track which placement performs best.

---

### 2. Paid Social Media Ad

```json
"attribution": {
  "source": "facebook",
  "medium": "cpc",
  "campaign": "osaka_food_tours_march_2025",
  "content": "carousel_ad_v2",
  "utmParams": {
    "utm_audience": "tourists_25_45",
    "utm_placement": "feed"
  }
}
```

**Use Case:** Facebook ad campaign targeting tourists. Track ROI by creative variant.

---

### 3. Email Campaign

```json
"attribution": {
  "source": "newsletter",
  "medium": "email",
  "campaign": "weekly_recommendations_2025_03",
  "content": "personalized_kyoto"
}
```

**Use Case:** Weekly email newsletter. Track which content variants drive engagement.

---

### 4. Organic Search

```json
"attribution": {
  "source": "google",
  "medium": "organic",
  "term": "things to do shibuya",
  "referrerUrl": "https://www.google.com/search?q=things+to+do+shibuya"
}
```

**Use Case:** User finds Gappy through Google search. Track keyword performance.

---

### 5. Partner Website Widget

```json
"attribution": {
  "source": "hotel_shibuya_001",
  "medium": "referral",
  "campaign": "partner_widget_integration",
  "referrerUrl": "https://hotel-shibuya.example.com/guest-services"
}
```

**Use Case:** Hotel website embeds Gappy widget. Track partner referral value.

---

### 6. Airport Kiosk

```json
"attribution": {
  "source": "airport_narita",
  "medium": "kiosk",
  "campaign": "narita_arrivals_welcome"
}
```

**Use Case:** Kiosk at airport arrival terminal. Track airport partnership effectiveness.

---

## UTM Parameter Mapping

If you already use standard UTM parameters, map them to attribution fields:

| UTM Parameter | Maps To | Example |
|---------------|---------|---------|
| `utm_source` | `source` | `google` |
| `utm_medium` | `medium` | `cpc` |
| `utm_campaign` | `campaign` | `spring_2025` |
| `utm_content` | `content` | `ad_variant_a` |
| `utm_term` | `term` | `tokyo activities` |
| (others) | `utmParams` | Custom params |

### Example URL
```
https://gappy.example.com/activities?
  utm_source=facebook&
  utm_medium=cpc&
  utm_campaign=osaka_food_tours&
  utm_content=carousel_v2&
  utm_audience=tourists
```

### Resulting Attribution
```json
"attribution": {
  "source": "facebook",
  "medium": "cpc",
  "campaign": "osaka_food_tours",
  "content": "carousel_v2",
  "utmParams": {
    "utm_audience": "tourists"
  }
}
```

---

## QR Code Attribution Best Practices

### Encoding Attribution in QR Codes

When generating QR codes, embed attribution as URL parameters:

```
https://gappy.example.com/activities/shibuya?
  utm_source=onsite_qr&
  utm_medium=flyer&
  utm_campaign=hotel_shibuya_spring_2025&
  utm_content=lobby_stand_01
```

### QR Touchpoint Identification

Use **both**:
1. `payload.touchpointId`: Specific QR instance (`qr_hotel_lobby_01`)
2. `attribution.content`: Campaign-level placement (`lobby_stand_01`)

This allows analysis at both individual QR and placement-type levels.

---

## Campaign Naming Conventions

### Recommended Pattern
```
<season/date>_<location/area>_<theme/product>_<audience>
```

**Examples:**
- `spring_2025_shibuya_activities_tourists`
- `golden_week_osaka_family_food`
- `winter_2025_kyoto_culture_seniors`
- `q1_2025_tokyo_nightlife_couples`

### Benefits
- Chronological sorting
- Easy filtering by location
- Clear theme identification
- Audience segmentation

---

## Attribution Analytics Examples

### Campaign Performance Query (BigQuery)
```sql
SELECT
  attribution.campaign,
  attribution.source,
  attribution.medium,
  COUNT(DISTINCT actor.actorId) AS unique_users,
  COUNT(*) AS total_events,
  COUNTIF(eventType = 'booking_complete') AS bookings,
  SUM(IF(eventType = 'booking_complete',
         payload.totalPrice, 0)) AS revenue
FROM `events.gap_time_events`
WHERE eventType IN ('qr_scan', 'activity_view', 'booking_complete')
  AND attribution.campaign IS NOT NULL
GROUP BY 1, 2, 3
ORDER BY revenue DESC;
```

### Source/Medium Attribution (Multi-Touch)
```sql
-- First-touch attribution
SELECT
  first_value(attribution.source) OVER (
    PARTITION BY actor.actorId
    ORDER BY occurredAt
  ) AS first_touch_source,
  first_value(attribution.medium) OVER (
    PARTITION BY actor.actorId
    ORDER BY occurredAt
  ) AS first_touch_medium,
  COUNT(DISTINCT CASE WHEN eventType = 'booking_complete'
                     THEN actor.actorId END) AS bookings
FROM `events.gap_time_events`
WHERE attribution.source IS NOT NULL
GROUP BY 1, 2;
```

---

## When to Include Attribution

### Always Include
- QR scans (identify placement)
- Campaign-driven traffic (ads, emails)
- Partner referrals (widget, OTA)

### Optional
- Organic app home usage
- Direct navigation
- Internal feature usage

### Never Required
- System-generated events
- Background processes

---

## Testing Attribution

Use the validation tool to ensure attribution is properly formatted:

```bash
# Create test event with attribution
cat > test-event.json <<EOF
{
  "eventId": "test-001",
  "eventType": "qr_scan",
  "eventVersion": "1.0.0",
  "occurredAt": "2025-03-15T10:00:00+09:00",
  "actor": {...},
  "context": {...},
  "location": {...},
  "attribution": {
    "source": "onsite_qr",
    "medium": "flyer",
    "campaign": "test_campaign"
  },
  "payload": {...}
}
EOF

# Validate
npx ts-node tools/validate.ts test-event.json
```

---

## Common Mistakes to Avoid

❌ **Inconsistent naming**
- Bad: `Spring2025`, `spring_25`, `spr-2025`
- Good: `spring_2025` (always)

❌ **Too granular campaigns**
- Bad: One campaign per QR code
- Good: Campaign per QR placement type

❌ **Missing source for paid traffic**
- Always include source for paid campaigns

❌ **Mixing attribution levels**
- Don't put touchpoint ID in campaign field
- Use `content` for creative variants

---

## Next Steps

- Learn validation: [05-validation-guide.md](./05-validation-guide.md)
- See analytics examples: [06-warehouse-and-analytics-examples.md](./06-warehouse-and-analytics-examples.md)
- Map existing trackers: [07-mapping-from-existing-trackers.md](./07-mapping-from-existing-trackers.md)
