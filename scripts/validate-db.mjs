import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const WROCLAW_DISTRICTS = new Set([
  'Krzyki',
  'Fabryczna',
  'Psie Pole',
  'Śródmieście',
  'Stare Miasto',
]);

const BBOX = {
  latMin: 50.09,
  latMax: 51.82,
  lngMin: 14.81,
  lngMax: 17.8,
};

const TLS_WARNING_CODES = new Set([
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'CERT_HAS_EXPIRED',
  'CERT_NOT_YET_VALID',
]);

function parseArgs(argv) {
  let filePath = path.join(ROOT, 'public', 'data', 'placowki.json');
  let checkUrls = false;
  let warnOnlyUrls = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check-urls') {
      checkUrls = true;
    } else if (arg === '--warn-only-urls') {
      warnOnlyUrls = true;
    } else if (arg === '--file' && argv[i + 1]) {
      filePath = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (arg.startsWith('--file=')) {
      filePath = path.resolve(process.cwd(), arg.slice('--file='.length));
    }
  }

  return { filePath, checkUrls, warnOnlyUrls };
}

function normalizeTuplePart(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function incrementMap(map, key) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

function formatMap(map) {
  return Array.from(map.entries())
    .sort((a, b) => String(a[0]).localeCompare(String(b[0]), 'pl'))
    .map(([k, v]) => `    ${k}: ${v}`)
    .join('\n');
}

async function checkSingleUrl(url, timeoutMs = 12000) {
  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 KlinikaPraktykUWr/1.0',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'pl-PL,pl;q=0.9,en;q=0.5',
  };

  async function tryFetch(method) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        method,
        redirect: 'follow',
        headers,
        signal: controller.signal,
      });
      if (response.body) {
        try {
          await response.body.cancel();
        } catch {
          // ignore cancellation errors
        }
      }
      return { ok: true, status: response.status };
    } catch (err) {
      const errorCode = err?.cause?.code || err?.code || null;
      return {
        ok: false,
        errorCode,
        error:
          err?.name === 'AbortError'
            ? `TIMEOUT (${timeoutMs}ms)`
            : errorCode || err?.message || String(err),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  let res = await tryFetch('HEAD');
  if (!res.ok || res.status === 405 || res.status === 403 || res.status === 501 || res.status === 400) {
    const getRes = await tryFetch('GET');
    if (getRes.ok) {
      res = getRes;
    } else if (!res.ok) {
      res = getRes;
    }
  }

  if (!res.ok) {
    const isTlsWarning =
      (res.errorCode && TLS_WARNING_CODES.has(res.errorCode)) ||
      String(res.error).includes('UNABLE_TO_VERIFY_LEAF_SIGNATURE') ||
      String(res.error).includes('CERT_HAS_EXPIRED');
    if (isTlsWarning) {
      return { url, category: 'TLS_WARNING', detail: res.error };
    }
    return { url, category: 'BROKEN', detail: res.error };
  }
  if (res.status >= 200 && res.status < 400) {
    return { url, category: 'OK', detail: `HTTP ${res.status}` };
  }
  if (res.status === 401 || res.status === 403 || res.status === 429) {
    return { url, category: 'BOT_WALL', detail: `HTTP ${res.status}` };
  }
  return { url, category: 'BROKEN', detail: `HTTP ${res.status}` };
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function next() {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const runners = Array.from({ length: Math.min(concurrency, items.length) }, () => next());
  await Promise.all(runners);
  return results;
}

async function main() {
  const { filePath, checkUrls, warnOnlyUrls } = parseArgs(process.argv.slice(2));
  const schemaPath = path.join(ROOT, 'schemas', 'placowki.schema.json');

  if (!fs.existsSync(schemaPath)) {
    console.error(`[validate:db] ERROR: Missing schema file at ${schemaPath}`);
    process.exit(1);
  }
  if (!fs.existsSync(filePath)) {
    console.error(`[validate:db] ERROR: Dataset file not found at ${filePath}`);
    process.exit(1);
  }

  let schema;
  let dataset;
  try {
    schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
  } catch (err) {
    console.error(`[validate:db] ERROR: Invalid JSON in schema: ${err.message}`);
    process.exit(1);
  }
  try {
    dataset = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    console.error(`[validate:db] ERROR: Invalid JSON in dataset (${filePath}): ${err.message}`);
    process.exit(1);
  }

  const ajv = new Ajv({ allErrors: true, strict: true, allowUnionTypes: true });
  addFormats(ajv);
  const validate = ajv.compile(schema);
  const schemaValid = validate(dataset);

  const errors = [];

  if (!schemaValid && validate.errors) {
    for (const err of validate.errors) {
      errors.push(`Schema ${err.instancePath || '/'}: ${err.message} (${JSON.stringify(err.params)})`);
    }
  }

  const facilities = Array.isArray(dataset?.facilities) ? dataset.facilities : [];

  if (dataset?.metadata && dataset.metadata.total_count !== facilities.length) {
    errors.push(
      `metadata.total_count (${dataset.metadata.total_count}) !== facilities.length (${facilities.length})`,
    );
  }

  const seenIds = new Set();
  const seenTuples = new Map();

  for (let i = 0; i < facilities.length; i += 1) {
    const f = facilities[i];
    const tag = f?.id || `index[${i}]`;

    if (f?.id) {
      if (seenIds.has(f.id)) {
        errors.push(`Duplicate facility id: "${f.id}"`);
      }
      seenIds.add(f.id);
    }

    const tupleKey = [
      normalizeTuplePart(f?.name),
      normalizeTuplePart(f?.department_name),
      normalizeTuplePart(f?.address),
    ].join(' | ');
    if (seenTuples.has(tupleKey)) {
      errors.push(
        `Duplicate (name + department_name + address): "${tag}" collides with "${seenTuples.get(tupleKey)}"`,
      );
    } else {
      seenTuples.set(tupleKey, tag);
    }

    const lat = f?.coordinates?.lat;
    const lng = f?.coordinates?.lng;
    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      lat < BBOX.latMin ||
      lat > BBOX.latMax ||
      lng < BBOX.lngMin ||
      lng > BBOX.lngMax
    ) {
      errors.push(
        `Facility "${tag}" coordinates (${lat}, ${lng}) outside Lower Silesia bbox [${BBOX.latMin}..${BBOX.latMax}, ${BBOX.lngMin}..${BBOX.lngMax}]`,
      );
    }

    if (f?.is_wroclaw === true) {
      if (f.distance_from_wroclaw_km !== 0) {
        errors.push(
          `Facility "${tag}" has is_wroclaw=true but distance_from_wroclaw_km=${f.distance_from_wroclaw_km} (expected 0)`,
        );
      }
      if (!WROCLAW_DISTRICTS.has(f.district)) {
        errors.push(
          `Facility "${tag}" has is_wroclaw=true but invalid Wrocław district="${f.district}" (expected one of ${Array.from(WROCLAW_DISTRICTS).join(', ')})`,
        );
      }
    } else if (f?.is_wroclaw === false) {
      if (typeof f.distance_from_wroclaw_km !== 'number' || f.distance_from_wroclaw_km <= 0) {
        errors.push(
          `Facility "${tag}" has is_wroclaw=false but distance_from_wroclaw_km=${f.distance_from_wroclaw_km} (expected > 0)`,
        );
      }
      if (f.district !== null) {
        errors.push(
          `Facility "${tag}" has is_wroclaw=false but district="${f.district}" (expected null)`,
        );
      }
    }

    if (f?.mode !== 'onsite') {
      errors.push(`Facility "${tag}" violates onsite-only rule: mode="${f?.mode}"`);
    }
    if (f?.supports_105h_single_site !== true) {
      errors.push(`Facility "${tag}" violates single-site 105h rule: supports_105h_single_site=${f?.supports_105h_single_site}`);
    }
  }

  // Coverage statistics
  const stats = {
    total: facilities.length,
    wroclaw: 0,
    outsideWroclaw: 0,
    cities: new Set(),
    districts: new Map(),
    byCategory: new Map(),
    byPriority: new Map(),
    byFinancial: new Map(),
    byVerification: new Map(),
    byKrk: new Map(),
    uwrHistorical: 0,
    supervisorConfirmed: 0,
    withEmail: 0,
    withPhone: 0,
    withForm: 0,
  };

  for (const f of facilities) {
    if (f.is_wroclaw) {
      stats.wroclaw += 1;
      incrementMap(stats.districts, f.district ?? 'null');
    } else {
      stats.outsideWroclaw += 1;
    }
    if (f.city) stats.cities.add(f.city);
    incrementMap(stats.byCategory, f.category);
    incrementMap(stats.byPriority, `Tier ${f.priority_tier}`);
    incrementMap(stats.byFinancial, f.financial_model);
    incrementMap(stats.byVerification, f.verification?.status ?? 'unknown');
    incrementMap(stats.byKrk, String(f.requirements?.requires_krk));
    if (f.uwr_historical_site) stats.uwrHistorical += 1;
    if (f.psychologist_supervisor_confirmed) stats.supervisorConfirmed += 1;
    if (f.contact?.email) stats.withEmail += 1;
    if (f.contact?.phone) stats.withPhone += 1;
    if (f.contact?.contact_form_url) stats.withForm += 1;
  }

  console.log('=== KlinikaPraktyk DB Validation Report ===');
  console.log(`File:   ${path.relative(ROOT, filePath)}`);
  console.log(`Schema: ${path.relative(ROOT, schemaPath)}`);
  console.log('');
  console.log(`Total facilities:        ${stats.total}`);
  console.log(`  Wrocław:               ${stats.wroclaw}`);
  console.log(`  Dolny Śląsk (outside): ${stats.outsideWroclaw}`);
  console.log(`  Distinct cities:       ${stats.cities.size}`);
  console.log(`  UWr historical sites:  ${stats.uwrHistorical}`);
  console.log(`  Psychologist confirmed:${stats.supervisorConfirmed}`);
  console.log(`  Contacts (email/phone/form): ${stats.withEmail} / ${stats.withPhone} / ${stats.withForm}`);
  console.log('  By priority_tier:\n' + formatMap(stats.byPriority));
  console.log('  By category:\n' + formatMap(stats.byCategory));
  console.log('  By financial_model:\n' + formatMap(stats.byFinancial));
  console.log('  By verification.status:\n' + formatMap(stats.byVerification));
  console.log('  By requires_krk:\n' + formatMap(stats.byKrk));
  if (stats.districts.size > 0) {
    console.log('  Wrocław districts:\n' + formatMap(stats.districts));
  }

  let brokenUrlCount = 0;

  if (checkUrls && facilities.length > 0) {
    const urlOwners = new Map();
    const registerUrl = (url, facilityId) => {
      if (!url || typeof url !== 'string') return;
      if (!urlOwners.has(url)) urlOwners.set(url, new Set());
      urlOwners.get(url).add(facilityId);
    };

    for (const f of facilities) {
      registerUrl(f.verification?.website, f.id);
      registerUrl(f.verification?.internship_page_url, f.id);
      registerUrl(f.contact?.contact_form_url, f.id);
      for (const src of f.verification?.source_urls ?? []) {
        registerUrl(src, f.id);
      }
    }

    const uniqueUrls = Array.from(urlOwners.keys());
    console.log(`\nChecking ${uniqueUrls.length} unique URLs (concurrency=8)...`);
    const urlResults = await runPool(uniqueUrls, 8, (u) => checkSingleUrl(u));

    const okUrls = urlResults.filter((r) => r.category === 'OK');
    const botWallUrls = urlResults.filter((r) => r.category === 'BOT_WALL');
    const tlsWarningUrls = urlResults.filter((r) => r.category === 'TLS_WARNING');
    const brokenUrls = urlResults.filter((r) => r.category === 'BROKEN');
    brokenUrlCount = brokenUrls.length;

    console.log(`  URLs OK (2xx/3xx):            ${okUrls.length}`);
    console.log(`  URLs Bot-Wall (401/403/429):  ${botWallUrls.length}`);
    console.log(`  URLs TLS Warning (CA/Clock):  ${tlsWarningUrls.length}`);
    console.log(`  URLs Broken (404/5xx/DNS):    ${brokenUrls.length}`);

    if (botWallUrls.length > 0) {
      console.log('\n[WARN] Bot-Wall / WAF responses (manual browser verification advised):');
      for (const item of botWallUrls) {
        console.log(`  - [${item.detail}] ${item.url} (facilities: ${Array.from(urlOwners.get(item.url)).join(', ')})`);
      }
    }
    if (tlsWarningUrls.length > 0) {
      console.log('\n[WARN] TLS Certificate / Chain warnings (missing intermediate CA or system clock skew — non-fatal):');
      for (const item of tlsWarningUrls) {
        console.log(`  - [${item.detail}] ${item.url} (facilities: ${Array.from(urlOwners.get(item.url)).join(', ')})`);
      }
    }
    if (brokenUrls.length > 0) {
      console.error('\n[FAIL] Broken URLs (404/5xx/DNS/Timeout):');
      for (const item of brokenUrls) {
        console.error(`  - [${item.detail}] ${item.url} (facilities: ${Array.from(urlOwners.get(item.url)).join(', ')})`);
      }
    }
  }

  if (errors.length > 0) {
    console.error(`\n[FAIL] Validation failed with ${errors.length} error(s):`);
    for (const msg of errors) {
      console.error(`  - ${msg}`);
    }
    process.exit(1);
  }

  if (brokenUrlCount > 0 && !warnOnlyUrls) {
    console.error(`\n[FAIL] ${brokenUrlCount} broken URL(s) detected.`);
    process.exit(1);
  }

  console.log('\n[PASS] Dataset conforms 100% to schemas/placowki.schema.json and UWr rules.');
}

main().catch((err) => {
  console.error('[validate:db] Fatal error:', err);
  process.exit(1);
});
