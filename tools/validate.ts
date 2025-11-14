#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import Ajv from "ajv";
import addFormats from "ajv-formats";

interface ValidationResult {
  valid: boolean;
  eventId?: string;
  eventType?: string;
  errors?: any[];
}

// Initialize AJV with formats support
const ajv = new Ajv({
  allErrors: true,
  strict: false,
  validateFormats: true,
});
addFormats(ajv);

/**
 * Recursively load all JSON schemas from a directory
 */
function loadSchemasFromDirectory(dirPath: string): void {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      loadSchemasFromDirectory(fullPath);
    } else if (entry.isFile() && entry.name.endsWith(".schema.json")) {
      try {
        const schemaContent = fs.readFileSync(fullPath, "utf-8");
        const schema = JSON.parse(schemaContent);
        ajv.addSchema(schema);
        console.log(`✓ Loaded schema: ${entry.name}`);
      } catch (error) {
        console.error(`✗ Failed to load schema ${entry.name}:`, error);
        process.exit(1);
      }
    }
  }
}

/**
 * Validate a single event object
 */
function validateEvent(event: any, lineNumber?: number): ValidationResult {
  const validate = ajv.getSchema(
    "https://schema.gappy.example.com/gap-time/index.schema.json"
  );

  if (!validate) {
    throw new Error("Root schema not found. Ensure index.schema.json is loaded.");
  }

  const valid = validate(event);
  const prefix = lineNumber ? `[Line ${lineNumber}] ` : "";

  return {
    valid: !!valid,
    eventId: event?.eventId,
    eventType: event?.eventType,
    errors: validate.errors || [],
  };
}

/**
 * Pretty print validation errors
 */
function formatErrors(errors: any[]): string {
  return errors
    .map((err) => {
      const path = err.instancePath || "/";
      const message = err.message || "unknown error";
      const params = err.params ? JSON.stringify(err.params) : "";
      return `  • ${path}: ${message} ${params}`;
    })
    .join("\n");
}

/**
 * Detect if content is NDJSON, JSON array, or single JSON object
 */
function detectFormat(content: string): "ndjson" | "array" | "object" {
  const trimmed = content.trim();

  if (trimmed.startsWith("[")) {
    return "array";
  }

  // Check if it looks like NDJSON (multiple lines, each starting with {)
  const lines = trimmed.split("\n").filter((line) => line.trim().length > 0);
  if (lines.length > 1 && lines.every((line) => line.trim().startsWith("{"))) {
    return "ndjson";
  }

  return "object";
}

/**
 * Main validation function
 */
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(`
Gap-time Event Log Schema Validator

Usage:
  npx ts-node tools/validate.ts <file-path> [options]

Arguments:
  <file-path>    Path to JSON or NDJSON file to validate

Options:
  --help, -h     Show this help message
  --ndjson       Force NDJSON format (one event per line)
  --verbose, -v  Show detailed validation output

Examples:
  # Validate a single JSON event
  npx ts-node tools/validate.ts examples/valid/qr-scan-basic.json

  # Validate NDJSON file with multiple events
  npx ts-node tools/validate.ts logs/events.ndjson

  # Force NDJSON format
  npx ts-node tools/validate.ts logs/events.log --ndjson
`);
    process.exit(0);
  }

  const filePath = args[0];
  const forceNdjson = args.includes("--ndjson");
  const verbose = args.includes("--verbose") || args.includes("-v");

  // Validate file exists
  if (!fs.existsSync(filePath)) {
    console.error(`✗ File not found: ${filePath}`);
    process.exit(1);
  }

  // Load all schemas
  console.log("\n📚 Loading schemas...\n");
  const schemaDir = path.join(__dirname, "..", "schema");
  loadSchemasFromDirectory(schemaDir);

  console.log("\n🔍 Validating events...\n");

  // Read file content
  const content = fs.readFileSync(filePath, "utf-8");
  const format = forceNdjson ? "ndjson" : detectFormat(content);

  let events: any[] = [];
  let parseError = false;

  try {
    if (format === "ndjson") {
      const lines = content
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      events = lines.map((line, index) => {
        try {
          return { event: JSON.parse(line), lineNumber: index + 1 };
        } catch (error) {
          console.error(`✗ JSON parse error on line ${index + 1}:`, error);
          parseError = true;
          return null;
        }
      }).filter(Boolean);
    } else if (format === "array") {
      const parsed = JSON.parse(content);
      if (!Array.isArray(parsed)) {
        throw new Error("Expected JSON array");
      }
      events = parsed.map((event, index) => ({
        event,
        lineNumber: index + 1,
      }));
    } else {
      const parsed = JSON.parse(content);
      events = [{ event: parsed, lineNumber: 1 }];
    }
  } catch (error) {
    console.error(`✗ Failed to parse JSON:`, error);
    process.exit(1);
  }

  if (parseError) {
    process.exit(1);
  }

  // Validate each event
  let validCount = 0;
  let invalidCount = 0;

  for (const { event, lineNumber } of events) {
    const result = validateEvent(event, format === "ndjson" ? lineNumber : undefined);

    if (result.valid) {
      validCount++;
      const eventInfo = result.eventType
        ? ` [${result.eventType}]`
        : "";
      const idInfo = result.eventId ? ` ${result.eventId.substring(0, 8)}...` : "";
      console.log(`✅ Valid event${eventInfo}${idInfo}`);
    } else {
      invalidCount++;
      const eventInfo = result.eventType
        ? ` [${result.eventType}]`
        : "";
      const idInfo = result.eventId ? ` ${result.eventId}` : "";
      console.log(`❌ Invalid event${eventInfo}${idInfo}`);

      if (result.errors && result.errors.length > 0) {
        console.log(formatErrors(result.errors));
      }
      console.log();
    }
  }

  // Summary
  console.log("\n" + "─".repeat(50));
  console.log(`📊 Validation Summary:`);
  console.log(`   Total events: ${events.length}`);
  console.log(`   ✅ Valid: ${validCount}`);
  console.log(`   ❌ Invalid: ${invalidCount}`);
  console.log("─".repeat(50) + "\n");

  // Exit with appropriate code
  process.exit(invalidCount > 0 ? 1 : 0);
}

// Run main function
main();
