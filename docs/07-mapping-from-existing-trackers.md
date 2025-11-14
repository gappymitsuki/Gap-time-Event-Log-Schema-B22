# Mapping from Existing Trackers

## Overview

This guide helps you map events from existing tracking systems (Google Analytics, custom event logs, etc.) to the Gap-time Event Log Schema.

**日本語要約:**
既に存在するトラッキングイベント（例: GA4、独自イベントログ）から、Gap-time Event Log Schemaへのマッピング例を示します。

---

## Google Analytics 4 (GA4) Mapping

### GA4 Event Structure

GA4 events have this structure:
```javascript
gtag('event', 'event_name', {
  param1: 'value1',
  param2: 'value2'
});
```

### Mapping Strategy

| GA4 Field | Maps To | Notes |
|-----------|---------|-------|
| `client_id` | `actor.actorId` | Hash if needed |
| `session_id` | `actor.sessionId` | Direct mapping |
| `event_name` | `eventType` | Requires mapping (see table below) |
| `event_timestamp` | `occurredAt` | Convert to ISO 8601 |
| `user_properties.language` | `actor.preferredLanguage` | Normalize to BCP-47 |
| `device.category` | `context.deviceCategory` | `mobile`, `desktop`, `tablet` |
| `traffic_source.source` | `attribution.source` | Direct mapping |
| `traffic_source.medium` | `attribution.medium` | Direct mapping |
| `geo.city` | `location.areaCode` | Normalize to area codes |
| `geo.latitude/longitude` | `location.latitude/longitude` | Direct mapping |

### GA4 Event Name Mapping

| GA4 Event | Gap-time Event Type | Payload Mapping |
|-----------|---------------------|-----------------|
| `qr_code_scan` | `qr_scan` | `touchpointId` ← `qr_code_id` |
| `view_item` | `activity_view` | `activity.activityId` ← `item_id` |
| `add_to_wishlist` | `activity_save` | `saveListType` ← `'wishlist'` |
| `begin_checkout` | `booking_start` | `bookingFlowId` ← `transaction_id` |
| `purchase` | `booking_complete` | `bookingId` ← `transaction_id` |
| `session_start` | `session_start` | Direct mapping |
| Custom events | Map to closest type | See examples below |

### Example: GA4 to Gap-time

**GA4 Event:**
```javascript
gtag('event', 'view_item', {
  item_id: 'act_shibuya_teamlab_01',
  item_name: 'TeamLab Borderless',
  item_category: 'art_experience',
  value: 3500,
  currency: 'JPY',
  source: 'qr_scan',
  campaign: 'spring_2025'
});
```

**Gap-time Event:**
```json
{
  "eventId": "generated-uuid",
  "eventType": "activity_view",
  "eventVersion": "1.0.0",
  "occurredAt": "2025-03-15T14:23:45+09:00",
  "actor": {
    "actorId": "hashed_ga_client_id",
    "actorType": "anonymous",
    "sessionId": "ga_session_id",
    "preferredLanguage": "en"
  },
  "context": {
    "partnerId": "derived_from_integration",
    "integrationId": "ga_web_tracking",
    "channel": "web",
    "deviceCategory": "from_ga_device_category"
  },
  "location": {
    "areaCode": "shibuya"
  },
  "attribution": {
    "source": "qr_scan",
    "campaign": "spring_2025"
  },
  "payload": {
    "activity": {
      "activityId": "act_shibuya_teamlab_01",
      "activitySource": "gappy"
    },
    "viewSource": "qr_deep_link"
  }
}
```

---

## Google Tag Manager (GTM) Integration

### Custom Event in GTM

**1. Create Data Layer Push:**

```javascript
// On QR scan
dataLayer.push({
  'event': 'gappy_qr_scan',
  'touchpointId': 'qr_hotel_lobby_01',
  'scanSurface': 'lobby_stand',
  'areaCode': 'shibuya',
  'partnerId': 'hotel_shibuya_001'
});

// On activity view
dataLayer.push({
  'event': 'gappy_activity_view',
  'activityId': 'act_shibuya_teamlab_01',
  'viewSource': 'qr_deep_link',
  'areaCode': 'shibuya'
});
```

**2. GTM Tag to Send to Endpoint:**

```javascript
// Custom HTML Tag
<script>
  (function() {
    var eventData = {
      eventId: generateUUID(),
      eventType: '{{Event Type}}',  // GTM variable
      eventVersion: '1.0.0',
      occurredAt: new Date().toISOString(),
      actor: {
        actorId: hashClientId('{{GA Client ID}}'),
        actorType: 'anonymous',
        sessionId: '{{GA Session ID}}',
        preferredLanguage: navigator.language.split('-')[0]
      },
      context: {
        partnerId: '{{Partner ID}}',
        integrationId: '{{Integration ID}}',
        channel: '{{Channel}}',
        deviceCategory: '{{Device Category}}',
        userAgent: navigator.userAgent
      },
      location: {
        areaCode: '{{Area Code}}'
      },
      payload: {
        // Constructed from data layer variables
        touchpointId: '{{Touchpoint ID}}',
        scanSurface: '{{Scan Surface}}',
        scanResult: 'landing_page'
      }
    };

    // Send to your ingestion endpoint
    fetch('https://api.gappy.example.com/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(eventData)
    });
  })();
</script>
```

---

## Custom JavaScript Event Mapping

### Example: Custom Tracker

**Existing Custom Tracker:**
```javascript
// Current implementation
tracker.logEvent('qr_scanned', {
  qr_id: 'hotel_001_lobby',
  location: 'Shibuya Hotel',
  user_id: 'anon_12345',
  timestamp: Date.now()
});
```

**Mapping Function:**
```javascript
function mapToGappyEvent(customEvent) {
  // Map event type
  const eventTypeMap = {
    'qr_scanned': 'qr_scan',
    'activity_clicked': 'activity_view',
    'activity_favorited': 'activity_save',
    'checkout_started': 'booking_start',
    'purchase_completed': 'booking_complete'
  };

  return {
    eventId: generateUUID(),
    eventType: eventTypeMap[customEvent.name] || 'session_start',
    eventVersion: '1.0.0',
    occurredAt: new Date(customEvent.timestamp).toISOString(),
    actor: {
      actorId: hashUserId(customEvent.user_id),
      actorType: customEvent.user_type || 'anonymous',
      sessionId: customEvent.session_id,
      preferredLanguage: customEvent.language || 'en'
    },
    context: {
      partnerId: customEvent.partner_id || 'unknown',
      integrationId: customEvent.integration_id || 'custom_tracker',
      channel: customEvent.channel || 'web',
      deviceCategory: customEvent.device_type || 'desktop',
      userAgent: customEvent.user_agent
    },
    location: {
      areaCode: customEvent.area_code || extractAreaFromLocation(customEvent.location)
    },
    attribution: customEvent.campaign ? {
      source: customEvent.source,
      medium: customEvent.medium,
      campaign: customEvent.campaign
    } : undefined,
    payload: mapPayload(eventTypeMap[customEvent.name], customEvent)
  };
}

function mapPayload(eventType, customEvent) {
  switch(eventType) {
    case 'qr_scan':
      return {
        touchpointId: customEvent.qr_id,
        scanSurface: customEvent.surface_type || 'other',
        scanResult: customEvent.result || 'landing_page'
      };

    case 'activity_view':
      return {
        activity: {
          activityId: customEvent.activity_id,
          activitySource: 'gappy'
        },
        viewSource: customEvent.view_source || 'other'
      };

    case 'activity_save':
      return {
        activity: {
          activityId: customEvent.activity_id,
          activitySource: 'gappy'
        },
        saveListType: customEvent.list_type || 'favorite',
        saveSource: customEvent.save_source || 'other'
      };

    // Add more cases...

    default:
      return customEvent.payload || {};
  }
}
```

---

## Partner-Specific Mappings

### Hotel Booking System

**Scenario:** Hotel has existing booking system tracking.

**Existing Event:**
```json
{
  "event_name": "room_service_booking",
  "guest_id": "G12345",
  "room_number": "305",
  "service_type": "activity_recommendation",
  "activity_name": "Shibuya Food Tour",
  "booked_at": "2025-03-15T14:30:00Z",
  "price": 5500,
  "currency": "JPY"
}
```

**Mapped Gap-time Event:**
```json
{
  "eventId": "uuid-from-booking-id",
  "eventType": "booking_complete",
  "eventVersion": "1.0.0",
  "occurredAt": "2025-03-15T14:30:00+09:00",
  "actor": {
    "actorId": "sha256_hash_of_guest_id",
    "actorType": "logged_in",
    "preferredLanguage": "en"
  },
  "context": {
    "partnerId": "hotel_shibuya_001",
    "integrationId": "hotel_booking_system_v1",
    "channel": "staff_assisted",
    "deviceCategory": "desktop"
  },
  "location": {
    "areaCode": "shibuya",
    "venueId": "venue_shibuya_hotel_001",
    "floor": "3F"
  },
  "payload": {
    "activity": {
      "activityId": "derived_from_activity_name",
      "activitySource": "partner"
    },
    "bookingFlowId": "generated_flow_id",
    "bookingId": "booking_id_from_system",
    "status": "confirmed",
    "totalPrice": 5500,
    "currency": "JPY",
    "startTime": "2025-03-16T18:00:00+09:00"
  }
}
```

### DMO Website

**Scenario:** DMO has WordPress site with custom tracking.

**Existing Event:**
```javascript
// WordPress tracking
wp_track_event('page_view', {
  page_title: 'Osaka Castle Experience',
  page_category: 'attractions',
  visitor_ip: '203.0.113.42',
  referrer: 'https://google.com/search'
});
```

**Mapping:**
```javascript
function mapWPToGappy(wpEvent) {
  return {
    eventId: generateUUID(),
    eventType: 'activity_view',
    eventVersion: '1.0.0',
    occurredAt: new Date().toISOString(),
    actor: {
      actorId: hashIpAddress(wpEvent.visitor_ip),  // Or use cookie
      actorType: 'anonymous',
      sessionId: wpEvent.session_id,
      preferredLanguage: detectLanguageFromBrowser()
    },
    context: {
      partnerId: 'dmo_osaka',
      integrationId: 'dmo_wordpress_site',
      channel: 'web',
      deviceCategory: detectDeviceCategory(),
      userAgent: navigator.userAgent
    },
    location: {
      areaCode: extractAreaFromPageCategory(wpEvent.page_category)
    },
    attribution: {
      referrerUrl: wpEvent.referrer
    },
    payload: {
      activity: {
        activityId: generateActivityIdFromTitle(wpEvent.page_title),
        activitySource: 'partner'
      },
      viewSource: detectViewSource(wpEvent.referrer)
    }
  };
}
```

---

## Mobile App SDK Mapping

### iOS/Android Existing Tracking

**Existing Firebase Analytics:**
```swift
// iOS
Analytics.logEvent("activity_viewed", parameters: [
  "activity_id": "osaka_castle_tour",
  "activity_name": "Osaka Castle Tour",
  "screen_name": "activity_detail",
  "user_id": "user_12345"
])
```

**Map to Gap-time:**
```swift
func mapToGappyEvent(firebaseEvent: FirebaseEvent) -> GappyEvent {
  return GappyEvent(
    eventId: UUID().uuidString,
    eventType: .activityView,
    eventVersion: "1.0.0",
    occurredAt: ISO8601DateFormatter().string(from: Date()),
    actor: Actor(
      actorId: hashUserId(firebaseEvent.userId),
      actorType: .loggedIn,
      sessionId: sessionManager.currentSessionId,
      deviceId: UIDevice.current.identifierForVendor?.uuidString,
      preferredLanguage: Locale.current.languageCode ?? "en"
    ),
    context: Context(
      partnerId: "gappy_direct",
      integrationId: "gappy_ios_app",
      channel: .nativeApp,
      deviceCategory: .mobile,
      appVersion: Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "unknown"
    ),
    location: Location(
      areaCode: extractAreaCode(from: firebaseEvent.activityId)
    ),
    payload: ActivityViewPayload(
      activity: ActivityRef(
        activityId: firebaseEvent.activityId,
        activitySource: .gappy
      ),
      viewSource: .categoryBrowse
    )
  )
}
```

---

## Batch Migration Script

### Python Migration Script

```python
import json
import hashlib
from datetime import datetime
from typing import Dict, Any

def hash_user_id(user_id: str) -> str:
    """Hash user ID for privacy"""
    return hashlib.sha256(user_id.encode()).hexdigest()[:16]

def map_legacy_event(legacy_event: Dict[str, Any]) -> Dict[str, Any]:
    """Map legacy event format to Gap-time schema"""

    # Event type mapping
    event_type_map = {
        'qr_scan': 'qr_scan',
        'page_view': 'activity_view',
        'add_favorite': 'activity_save',
        'start_booking': 'booking_start',
        'complete_booking': 'booking_complete'
    }

    # Convert timestamp
    occurred_at = datetime.fromtimestamp(
        legacy_event['timestamp'] / 1000
    ).isoformat() + '+09:00'

    # Build Gap-time event
    gappy_event = {
        'eventId': legacy_event.get('id', generate_uuid()),
        'eventType': event_type_map.get(legacy_event['type'], 'session_start'),
        'eventVersion': '1.0.0',
        'occurredAt': occurred_at,
        'actor': {
            'actorId': hash_user_id(legacy_event['user_id']),
            'actorType': 'anonymous' if legacy_event.get('anonymous') else 'logged_in',
            'sessionId': legacy_event.get('session_id'),
            'preferredLanguage': legacy_event.get('language', 'en')
        },
        'context': {
            'partnerId': legacy_event.get('partner_id', 'unknown'),
            'integrationId': 'legacy_migration',
            'channel': legacy_event.get('channel', 'web'),
            'deviceCategory': legacy_event.get('device_type', 'desktop')
        },
        'location': {
            'areaCode': legacy_event.get('area', 'unknown')
        },
        'payload': map_payload(
            event_type_map.get(legacy_event['type']),
            legacy_event
        )
    }

    # Add attribution if present
    if 'campaign' in legacy_event:
        gappy_event['attribution'] = {
            'source': legacy_event.get('source'),
            'medium': legacy_event.get('medium'),
            'campaign': legacy_event['campaign']
        }

    return gappy_event

def map_payload(event_type: str, legacy: Dict[str, Any]) -> Dict[str, Any]:
    """Map payload based on event type"""
    if event_type == 'qr_scan':
        return {
            'touchpointId': legacy.get('qr_id', 'unknown'),
            'scanSurface': legacy.get('surface', 'other'),
            'scanResult': 'landing_page'
        }
    elif event_type == 'activity_view':
        return {
            'activity': {
                'activityId': legacy.get('activity_id'),
                'activitySource': 'gappy'
            },
            'viewSource': 'other'
        }
    # Add more mappings...
    return {}

# Usage
with open('legacy_events.jsonl', 'r') as f_in:
    with open('gappy_events.ndjson', 'w') as f_out:
        for line in f_in:
            legacy_event = json.loads(line)
            gappy_event = map_legacy_event(legacy_event)
            f_out.write(json.dumps(gappy_event) + '\n')

print("Migration complete!")
```

---

## Validation After Migration

After mapping events, always validate:

```bash
# Validate migrated events
npx ts-node tools/validate.ts gappy_events.ndjson

# Check for common issues
grep -c "actorId" gappy_events.ndjson
grep -c "eventType" gappy_events.ndjson
```

---

## Common Mapping Challenges

### 1. Missing Fields

**Problem:** Legacy system doesn't track `partnerId`.

**Solution:** Add default or derive from context:
```javascript
partnerId: customEvent.partner_id || 'legacy_unknown'
```

### 2. Different Time Formats

**Problem:** Legacy uses Unix timestamp.

**Solution:** Convert to ISO 8601:
```javascript
occurredAt: new Date(legacyEvent.timestamp * 1000).toISOString()
```

### 3. Inconsistent Event Names

**Problem:** 100+ different event names in legacy system.

**Solution:** Group into Gap-time event types:
```javascript
const eventTypeMapping = {
  'clicked_activity': 'activity_view',
  'viewed_activity': 'activity_view',
  'opened_activity': 'activity_view',
  'added_to_favorites': 'activity_save',
  'saved_for_later': 'activity_save',
  // ... consolidate similar events
};
```

### 4. PII in Legacy Events

**Problem:** Legacy events contain email addresses.

**Solution:** Hash before mapping:
```javascript
actorId: crypto.createHash('sha256')
  .update(legacyEvent.email + SALT)
  .digest('hex')
```

---

## Testing Your Mapping

```javascript
// Unit test example
describe('Legacy to Gappy mapping', () => {
  it('should map QR scan event correctly', () => {
    const legacy = {
      type: 'qr_scan',
      qr_id: 'hotel_001',
      user_id: 'user123',
      timestamp: 1710482625000
    };

    const gappy = mapLegacyEvent(legacy);

    expect(gappy.eventType).toBe('qr_scan');
    expect(gappy.payload.touchpointId).toBe('hotel_001');
    expect(gappy.actor.actorId).toBeTruthy();
  });
});
```

---

## Next Steps

- Review validation guide: [05-validation-guide.md](./05-validation-guide.md)
- See analytics examples: [06-warehouse-and-analytics-examples.md](./06-warehouse-and-analytics-examples.md)
- Test your mapped events with the validation tool
- Set up continuous migration pipeline for ongoing events
