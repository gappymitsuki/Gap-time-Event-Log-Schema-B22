# Validation Guide

## Overview

This guide explains how to validate Gap-time events against the schema using the included validation tool. Validation ensures your events conform to the schema before sending them to the analytics pipeline.

---

## Prerequisites

```bash
# Install dependencies
npm install

# Verify installation
npx ts-node tools/validate.ts --help
```

---

## Basic Usage

### Validate a Single JSON File

```bash
npx ts-node tools/validate.ts examples/valid/qr-scan-basic.json
```

**Output (success):**
```
📚 Loading schemas...

✓ Loaded schema: event-envelope.schema.json
✓ Loaded schema: actor.schema.json
✓ Loaded schema: context.schema.json
✓ Loaded schema: location.schema.json
✓ Loaded schema: attribution.schema.json
✓ Loaded schema: activity-ref.schema.json
✓ Loaded schema: qr-scan.schema.json
...

🔍 Validating events...

✅ Valid event [qr_scan] 550e8400...

──────────────────────────────────────────────────
📊 Validation Summary:
   Total events: 1
   ✅ Valid: 1
   ❌ Invalid: 0
──────────────────────────────────────────────────
```

### Validate Multiple Events (NDJSON)

NDJSON (Newline Delimited JSON) format: one event per line.

```bash
# Create NDJSON file
cat examples/valid/qr-scan-basic.json > events.ndjson
cat examples/valid/activity-view-web-widget.json >> events.ndjson

# Validate
npx ts-node tools/validate.ts events.ndjson
```

### Validate JSON Array

```bash
# Create array file
echo '[' > events-array.json
cat examples/valid/qr-scan-basic.json >> events-array.json
echo ',' >> events-array.json
cat examples/valid/activity-view-web-widget.json >> events-array.json
echo ']' >> events-array.json

# Validate
npx ts-node tools/validate.ts events-array.json
```

---

## Validation Tool Options

```bash
# Show help
npx ts-node tools/validate.ts --help

# Force NDJSON format
npx ts-node tools/validate.ts logs/events.log --ndjson

# Verbose output
npx ts-node tools/validate.ts events.json --verbose
```

---

## Common Validation Errors

### 1. Missing Required Fields

**Error:**
```
❌ Invalid event [qr_scan] bb0e8400...
  • : must have required property 'eventType'
  • : must have required property 'location'
```

**Cause:** Required top-level fields are missing.

**Fix:** Ensure all required envelope fields are present:
- `eventId`
- `eventType`
- `eventVersion`
- `occurredAt`
- `actor`
- `context`
- `location`
- `payload`

**Example:** See `examples/invalid/missing-required-fields.json`

---

### 2. Wrong Data Types

**Error:**
```
❌ Invalid event [activity_view] cc0e8400...
  • /occurredAt: must match format "date-time"
  • /location/latitude: must be number
  • /payload/viewPosition: must be integer
```

**Cause:** Fields have incorrect types.

**Fix:** Check field types:
- `occurredAt`: Must be ISO 8601 string with timezone
- `latitude`/`longitude`: Must be numbers (or null)
- `viewPosition`: Must be integer, not string

**Example:** See `examples/invalid/wrong-types.json`

---

### 3. Invalid Enum Values

**Error:**
```
❌ Invalid event [unknown] dd0e8400...
  • /eventType: must be equal to one of the allowed values
    {"allowedValues":["qr_scan","activity_view",...]}
```

**Cause:** Field value not in allowed enum.

**Fix:** Use only allowed values:
- `eventType`: `qr_scan`, `activity_view`, `activity_save`, `booking_start`, `booking_complete`, `booking_cancel`, `session_start`, `session_end`
- `actor.actorType`: `anonymous`, `logged_in`, `kiosk`, `staff_assisted`
- `context.channel`: `web`, `mobile_web`, `native_app`, `kiosk`, `tablet`, `printed_qr`
- etc.

**Example:** See `examples/invalid/unknown-event-type.json`

---

### 4. Invalid Date-Time Format

**Error:**
```
❌ Invalid event [qr_scan]
  • /occurredAt: must match format "date-time"
```

**Cause:** `occurredAt` is not valid ISO 8601.

**Fix:** Use proper ISO 8601 with timezone:

**❌ Wrong:**
```json
"occurredAt": "2025-03-15 14:23:45"
"occurredAt": "2025-03-15T14:23:45"
"occurredAt": "1710482625000"
```

**✅ Correct:**
```json
"occurredAt": "2025-03-15T14:23:45+09:00"
"occurredAt": "2025-03-15T05:23:45Z"
```

---

### 5. Invalid Language Code

**Error:**
```
❌ Invalid event
  • /actor/preferredLanguage: must match pattern
```

**Cause:** Language code doesn't follow BCP-47.

**Fix:** Use valid BCP-47 codes:

**❌ Wrong:**
```json
"preferredLanguage": "english"
"preferredLanguage": "JP"
```

**✅ Correct:**
```json
"preferredLanguage": "en"
"preferredLanguage": "ja"
"preferredLanguage": "zh-CN"
"preferredLanguage": "en-US"
```

---

### 6. Payload Mismatch

**Error:**
```
❌ Invalid event [qr_scan]
  • /payload: must have required property 'touchpointId'
  • /payload: must have required property 'scanSurface'
```

**Cause:** Payload doesn't match `eventType` requirements.

**Fix:** Ensure payload matches event type schema:
- `qr_scan` → needs `touchpointId`, `scanSurface`, `scanResult`
- `activity_view` → needs `activity`, `viewSource`
- `booking_start` → needs `activity`, `bookingFlowId`
- etc.

---

## Validation in CI/CD Pipeline

### GitHub Actions Example

```yaml
# .github/workflows/validate-events.yml
name: Validate Event Logs

on:
  push:
    paths:
      - 'logs/**/*.json'
      - 'logs/**/*.ndjson'

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm install
      - run: npx ts-node tools/validate.ts logs/events.ndjson
```

### Pre-commit Hook

```bash
# .git/hooks/pre-commit
#!/bin/bash

echo "Validating event logs..."

for file in logs/*.json logs/*.ndjson; do
  if [ -f "$file" ]; then
    npx ts-node tools/validate.ts "$file"
    if [ $? -ne 0 ]; then
      echo "❌ Validation failed for $file"
      exit 1
    fi
  fi
done

echo "✅ All events valid"
```

---

## Validation in Application Code

### JavaScript/TypeScript

```typescript
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import indexSchema from './schema/index.schema.json';

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);

// Load all schemas
// ... (load from schema/ directory)

const validate = ajv.compile(indexSchema);

function validateEvent(event: any): boolean {
  const valid = validate(event);
  if (!valid) {
    console.error('Validation errors:', validate.errors);
    return false;
  }
  return true;
}

// Usage
const event = {
  eventId: '123',
  eventType: 'qr_scan',
  // ... rest of event
};

if (validateEvent(event)) {
  // Send to analytics pipeline
  sendToWarehouse(event);
}
```

### Python

```python
import json
import jsonschema
from jsonschema import validate

# Load schema
with open('schema/index.schema.json') as f:
    schema = json.load(f)

# Load event
with open('event.json') as f:
    event = json.load(f)

# Validate
try:
    validate(instance=event, schema=schema)
    print("✅ Event is valid")
except jsonschema.exceptions.ValidationError as err:
    print(f"❌ Validation error: {err.message}")
```

---

## Testing Your Events

### 1. Create Test Event

```bash
cat > test-event.json <<'EOF'
{
  "eventId": "test-001",
  "eventType": "activity_view",
  "eventVersion": "1.0.0",
  "occurredAt": "2025-03-15T10:00:00+09:00",
  "actor": {
    "actorId": "test_actor_001",
    "actorType": "anonymous",
    "sessionId": "test_session_001",
    "preferredLanguage": "en"
  },
  "context": {
    "partnerId": "test_partner",
    "integrationId": "test_integration",
    "channel": "web",
    "deviceCategory": "desktop"
  },
  "location": {
    "areaCode": "shibuya"
  },
  "payload": {
    "activity": {
      "activityId": "test_activity_001",
      "activitySource": "gappy"
    },
    "viewSource": "search_results"
  }
}
EOF
```

### 2. Validate

```bash
npx ts-node tools/validate.ts test-event.json
```

### 3. Fix Errors and Repeat

Iterate until validation passes.

---

## Batch Validation

### Validate All Examples

```bash
# Valid examples (should all pass)
for file in examples/valid/*.json; do
  echo "Validating: $file"
  npx ts-node tools/validate.ts "$file"
done

# Invalid examples (should all fail)
for file in examples/invalid/*.json; do
  echo "Validating: $file"
  npx ts-node tools/validate.ts "$file" && echo "UNEXPECTED SUCCESS" || echo "Expected failure"
done
```

### Using the Sample Script

```bash
chmod +x tools/sample-validation.sh
./tools/sample-validation.sh
```

---

## Debugging Tips

### 1. Use JSON Linters First

Before schema validation, ensure JSON is syntactically valid:

```bash
# Using jq
cat event.json | jq . > /dev/null && echo "Valid JSON" || echo "Invalid JSON"

# Using python
python -m json.tool event.json > /dev/null && echo "Valid JSON" || echo "Invalid JSON"
```

### 2. Check Schema References

If validation fails unexpectedly, ensure:
- All schema files exist in `schema/` directory
- `$ref` paths are correct
- Schema IDs match references

### 3. Validate One Field at a Time

If complex event fails, validate sub-objects separately:

```typescript
// Validate actor only
const actorSchema = require('./schema/common/actor.schema.json');
const actorValidate = ajv.compile(actorSchema);
actorValidate(event.actor);
```

### 4. Use Verbose Mode

```bash
npx ts-node tools/validate.ts event.json --verbose
```

---

## Performance Considerations

### Caching Compiled Schemas

For high-throughput validation, cache compiled schemas:

```typescript
// Create validator once
const validator = ajv.compile(indexSchema);

// Reuse for multiple events
events.forEach(event => {
  const valid = validator(event);
  // ...
});
```

### Batch Processing

For NDJSON files, process in batches:

```typescript
const BATCH_SIZE = 1000;
let batch = [];

for (const line of lines) {
  batch.push(JSON.parse(line));

  if (batch.length >= BATCH_SIZE) {
    validateBatch(batch);
    batch = [];
  }
}
```

---

## Next Steps

- Review analytics examples: [06-warehouse-and-analytics-examples.md](./06-warehouse-and-analytics-examples.md)
- Learn about mapping: [07-mapping-from-existing-trackers.md](./07-mapping-from-existing-trackers.md)
- Check example events: `examples/valid/` and `examples/invalid/`
