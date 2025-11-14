#!/bin/bash

# Sample validation script demonstrating common usage patterns

echo "=========================================="
echo "Gap-time Event Log Schema - Validation Examples"
echo "=========================================="
echo ""

echo "1️⃣  Validating a single valid QR scan event..."
npx ts-node tools/validate.ts examples/valid/qr-scan-basic.json
echo ""

echo "2️⃣  Validating a valid activity view event..."
npx ts-node tools/validate.ts examples/valid/activity-view-web-widget.json
echo ""

echo "3️⃣  Validating an invalid event (should fail)..."
npx ts-node tools/validate.ts examples/invalid/missing-required-fields.json || echo "⚠️  Validation failed as expected"
echo ""

echo "4️⃣  Validating all valid examples..."
for file in examples/valid/*.json; do
    echo "Validating: $file"
    npx ts-node tools/validate.ts "$file"
done
echo ""

echo "✅ Sample validation complete!"
