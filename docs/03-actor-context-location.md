# Actor, Context, and Location

## Overview

Every event includes three core components that provide essential context:
- **Actor**: Who performed the action (privacy-aware, no PII)
- **Context**: Technical and integration context
- **Location**: Geographic and venue information

These components are defined as reusable schemas in `schema/common/`.

---

## Actor Schema

**Schema File:** `schema/common/actor.schema.json`

### Purpose
Identifies the user/actor who triggered the event while maintaining privacy. No personally identifiable information (PII) is required.

### Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `actorId` | string | Yes | Hashed/pseudonymous identifier (consistent per user) |
| `actorType` | enum | Yes | `anonymous`, `logged_in`, `kiosk`, `staff_assisted` |
| `sessionId` | string | No | Session identifier (recommended for session tracking) |
| `deviceId` | string | No | Device/install ID (persistent across sessions) |
| `preferredLanguage` | string | Yes | BCP-47 language code (e.g., `en`, `ja`, `zh-CN`) |

### Actor ID Best Practices

**DO:**
- Use SHA-256 hash of user email/ID for logged-in users
- Use consistent browser fingerprint for anonymous users
- Use device ID for kiosks
- Make IDs collision-resistant and stable across sessions

**DON'T:**
- Use actual email addresses, names, or phone numbers
- Use session IDs as actor IDs (sessions are temporary)
- Use IP addresses as actor IDs (they change)

**Example Implementations:**

```javascript
// Logged-in user
const actorId = crypto
  .createHash('sha256')
  .update(userEmail + APP_SALT)
  .digest('hex')
  .substring(0, 16);

// Anonymous user (browser fingerprint)
const actorId = 'anon_' + fingerprintJS();

// Kiosk
const actorId = 'kiosk_narita_terminal1_device_03';
```

### Actor Types

| Type | When to Use | Example Use Case |
|------|-------------|------------------|
| `anonymous` | User not logged in, no account | QR scan from random visitor |
| `logged_in` | User authenticated with account | Booking from registered user |
| `kiosk` | Public kiosk/tablet device | Airport information terminal |
| `staff_assisted` | Staff helping customer | Hotel concierge assisting guest |

### Complete Example

```json
"actor": {
  "actorId": "sha256_a1b2c3d4e5f6",
  "actorType": "logged_in",
  "sessionId": "sess_mobile_app_20250315_140000",
  "deviceId": "device_ios_12345abcdef",
  "preferredLanguage": "ja"
}
```

---

## Context Schema

**Schema File:** `schema/common/context.schema.json`

### Purpose
Provides technical and integration context: which partner, which integration, device details, etc.

### Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `partnerId` | string | Yes | Partner identifier (e.g., `hotel_shibuya_001`, `dmo_osaka`) |
| `integrationId` | string | Yes | Specific integration instance (e.g., `hotel_web_widget_01`) |
| `channel` | enum | Yes | `web`, `mobile_web`, `native_app`, `kiosk`, `tablet`, `printed_qr` |
| `deviceCategory` | enum | Yes | `desktop`, `mobile`, `tablet`, `kiosk`, `other` |
| `userAgent` | string | No | User agent string (recommended for web) |
| `appVersion` | string | No | App version (for native apps, format: `X.Y.Z`) |
| `widgetType` | string | No | Widget/component type |
| `experimentVariant` | string | No | A/B test variant identifier |

### Partner & Integration IDs

**Partner ID Conventions:**
- Hotels: `hotel_<location>_<identifier>` (e.g., `hotel_shibuya_001`)
- DMOs: `dmo_<region>` (e.g., `dmo_osaka`, `dmo_kyoto`)
- Malls: `mall_<location>` (e.g., `mall_harajuku`)
- OTAs: `ota_<name>` (e.g., `ota_klook`, `ota_viator`)
- Info Centers: `info_<location>` (e.g., `info_narita_terminal1`)
- Gappy Direct: `gappy_direct`

**Integration ID Conventions:**
- Web widgets: `<partner>_web_widget_<version>`
- Mobile apps: `<partner>_<platform>_app`
- Kiosks: `<partner>_kiosk_<location>_<device_number>`
- QR campaigns: `<partner>_qr_campaign_<campaign_id>`

### Channel vs Device Category

**Channel**: The technical medium
- `web`: Desktop browser
- `mobile_web`: Mobile browser
- `native_app`: iOS/Android app
- `kiosk`: Fixed kiosk terminal
- `tablet`: Tablet device
- `printed_qr`: Physical QR code scan (user's own device)

**Device Category**: The device type
- `desktop`: Laptop/desktop computer
- `mobile`: Smartphone
- `tablet`: Tablet device
- `kiosk`: Kiosk terminal
- `other`: Unknown or other

### Complete Example

```json
"context": {
  "partnerId": "hotel_shibuya_001",
  "integrationId": "hotel_web_widget_01",
  "channel": "mobile_web",
  "deviceCategory": "mobile",
  "userAgent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15",
  "widgetType": "gappy_partner_widget_v1",
  "experimentVariant": "variant_b_larger_cta"
}
```

---

## Location Schema

**Schema File:** `schema/common/location.schema.json`

### Purpose
Captures geographic and venue information for the event.

### Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `areaCode` | string | Yes | Area identifier (e.g., `shibuya`, `osaka_namba`) |
| `venueId` | string | No | Venue identifier |
| `venueName` | string | No | Human-readable venue name |
| `latitude` | number/null | No | Latitude (WGS84, -90 to 90) |
| `longitude` | number/null | No | Longitude (WGS84, -180 to 180) |
| `floor` | string | No | Floor level (e.g., `B1`, `2F`, `G`) |

### Area Code Conventions

Area codes should be:
- Lowercase
- Underscore-separated for multi-word names
- Based on recognizable district/neighborhood names

**Examples:**
- Tokyo: `shibuya`, `shinjuku`, `harajuku`, `roppongi`
- Osaka: `osaka_namba`, `osaka_umeda`, `osaka_dotonbori`
- Kyoto: `kyoto_gion`, `kyoto_arashiyama`
- Airports: `narita_airport`, `haneda_airport`, `kansai_airport`

### Venue ID Conventions

Venue IDs should uniquely identify a specific facility:
- Hotels: `venue_<area>_hotel_<identifier>`
- Malls: `venue_<area>_mall_<identifier>`
- Info Centers: `venue_<area>_info_center`
- Tourist Spots: `venue_<area>_<spot_name>`

### Coordinates

- Use WGS84 (GPS standard)
- Latitude: -90 (South) to 90 (North)
- Longitude: -180 (West) to 180 (East)
- Can be `null` if not available
- Precision: 6 decimal places is sufficient (~0.1 meters)

**Japan Examples:**
- Tokyo Station: `35.681236, 139.767125`
- Osaka Castle: `34.687315, 135.526201`
- Kyoto Station: `34.985849, 135.758767`

### Floor Notation

Use Japanese building floor conventions:
- `B2`, `B1`: Basement levels
- `G`, `1F`: Ground floor
- `2F`, `3F`, etc.: Upper floors
- `RF`: Rooftop

### Complete Example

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

## Privacy Considerations

### What to Include
✅ Hashed/pseudonymous user IDs
✅ Device fingerprints (non-reversible)
✅ Session IDs (temporary)
✅ Approximate location (area-level)
✅ Language preferences
✅ Technical context (device, channel)

### What to Avoid
❌ Email addresses
❌ Full names
❌ Phone numbers
❌ Payment information
❌ Precise GPS coordinates (when unnecessary)
❌ Government IDs

### GDPR/Privacy Compliance

The schema is designed for privacy compliance:
- No direct PII in required fields
- Actor IDs are pseudonymous (not reversible)
- Location is venue/area-level (not precise tracking)
- User can be forgotten by deleting actor ID mapping

**Data Retention Recommendations:**
- Keep events for analytics: 2-3 years
- Archive older events to cold storage
- Delete actor ID mappings on user request
- Implement right-to-erasure procedures

---

## Common Patterns

### Mobile App Event
```json
{
  "actor": {
    "actorId": "sha256_user123",
    "actorType": "logged_in",
    "sessionId": "sess_app_001",
    "deviceId": "device_ios_xyz",
    "preferredLanguage": "en"
  },
  "context": {
    "partnerId": "gappy_direct",
    "integrationId": "gappy_ios_app",
    "channel": "native_app",
    "deviceCategory": "mobile",
    "appVersion": "2.3.1"
  },
  "location": {
    "areaCode": "shibuya",
    "latitude": 35.6595,
    "longitude": 139.7004
  }
}
```

### Kiosk Event
```json
{
  "actor": {
    "actorId": "kiosk_narita_t1_03",
    "actorType": "kiosk",
    "sessionId": "sess_kiosk_001",
    "preferredLanguage": "ja"
  },
  "context": {
    "partnerId": "airport_narita",
    "integrationId": "narita_terminal1_kiosk_03",
    "channel": "kiosk",
    "deviceCategory": "kiosk"
  },
  "location": {
    "areaCode": "narita_airport",
    "venueId": "venue_narita_terminal1",
    "venueName": "Narita International Airport Terminal 1",
    "floor": "1F"
  }
}
```

### QR Scan Event
```json
{
  "actor": {
    "actorId": "anon_browser_abc123",
    "actorType": "anonymous",
    "sessionId": "sess_qr_001",
    "preferredLanguage": "en"
  },
  "context": {
    "partnerId": "hotel_shibuya_001",
    "integrationId": "hotel_qr_campaign_v1",
    "channel": "printed_qr",
    "deviceCategory": "mobile"
  },
  "location": {
    "areaCode": "shibuya",
    "venueId": "venue_shibuya_hotel_001",
    "floor": "1F"
  }
}
```

---

## Next Steps

- Learn about attribution: [04-attribution-and-utm.md](./04-attribution-and-utm.md)
- Validate your events: [05-validation-guide.md](./05-validation-guide.md)
- See analytics examples: [06-warehouse-and-analytics-examples.md](./06-warehouse-and-analytics-examples.md)
