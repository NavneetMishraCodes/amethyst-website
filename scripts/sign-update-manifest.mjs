#!/usr/bin/env node
/**
 * Signs and verifies Amethyst update manifests with Ed25519.
 *
 * The signature covers the canonical JSON form of the manifest with the
 * `signature` field removed. Canonical JSON sorts object keys recursively and
 * emits no insignificant whitespace. The Flutter app verifies the same bytes.
 *
 * Sign:
 *   node scripts/sign-update-manifest.mjs public/updates/stable.json \
 *     --key "$HOME/.config/amethyst-update-keys/private.pem" \
 *     --key-id amethyst-ecos-stable-1
 *
 * Verify with the public key (or the private key):
 *   node scripts/sign-update-manifest.mjs --verify public/updates/stable.json \
 *     --public-key <base64 raw 32-byte public key>
 *   node scripts/sign-update-manifest.mjs --verify public/updates/stable.json \
 *     --key "$HOME/.config/amethyst-update-keys/private.pem"
 *
 * Generate a key pair once (keep the private key outside both repositories):
 *   node scripts/sign-update-manifest.mjs --generate \
 *     "$HOME/.config/amethyst-update-keys/private.pem"
 *
 * The private key is never written into a repository and never embedded in
 * the app. Only the raw public key is given to the app build.
 */
import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign,
  verify as verifySignature,
} from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const value = argv[i];
    if (value === '--key' || value === '--key-id' || value === '--generate' || value === '--public-key') {
      const next = argv[++i];
      if (next === undefined) fail(`Missing value for ${value}`);
      args[value.slice(2)] = next;
    } else if (value === '--verify') {
      args.verify = true;
    } else if (value.startsWith('--')) {
      fail(`Unknown argument: ${value}`);
    } else {
      args._.push(value);
    }
  }
  return args;
}

/** Canonical JSON: sorted keys, compact, matches the Dart implementation. */
export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(',')}}`;
}

export function signingPayload(manifest) {
  const copy = { ...manifest };
  delete copy.signature;
  return Buffer.from(canonicalJson(copy), 'utf8');
}

function readManifest(path) {
  if (!path) fail('Missing manifest path.');
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch (error) {
    fail(`Could not read manifest ${path}: ${error.message}`);
  }
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch (error) {
    fail(`Manifest ${path} is not valid JSON: ${error.message}`);
  }
  if (manifest === null || typeof manifest !== 'object' || Array.isArray(manifest)) {
    fail(`Manifest ${path} must be a JSON object.`);
  }
  return manifest;
}

function readPrivateKey(path) {
  if (!path) fail('Missing --key <private-key.pem>.');
  let privateKey;
  try {
    privateKey = createPrivateKey(readFileSync(path, 'utf8'));
  } catch (error) {
    fail(`Could not read private key ${path}: ${error.message}`);
  }
  if (privateKey.asymmetricKeyType !== 'ed25519') {
    fail('The signing key must be an Ed25519 private key.');
  }
  return privateKey;
}

function rawPublicKeyFromPrivateKey(privateKey) {
  return createPublicKey(privateKey).export({ type: 'spki', format: 'der' }).subarray(-32);
}

function decodePublicKeyBase64(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    fail('--public-key must be the base64 raw 32-byte Ed25519 public key.');
  }
  const raw = Buffer.from(value.trim(), 'base64');
  if (raw.length !== 32) {
    fail(`The public key must decode to 32 bytes, got ${raw.length}.`);
  }
  return raw;
}

function verifyManifestSignature(manifest, publicRaw) {
  const signature = manifest.signature;
  if (!signature || typeof signature !== 'object') {
    return { ok: false, reason: 'the manifest has no signature' };
  }
  if (signature.algorithm !== 'ed25519') {
    return { ok: false, reason: `unsupported signature algorithm ${signature.algorithm}` };
  }
  if (typeof signature.value !== 'string') {
    return { ok: false, reason: 'the signature value is missing' };
  }
  let signatureBytes;
  try {
    signatureBytes = Buffer.from(signature.value, 'base64');
  } catch {
    return { ok: false, reason: 'the signature value is not valid base64' };
  }
  if (signatureBytes.length !== 64) {
    return { ok: false, reason: `the signature must be 64 bytes, got ${signatureBytes.length}` };
  }
  let publicKey;
  try {
    publicKey = createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, publicRaw]),
      format: 'der',
      type: 'spki',
    });
  } catch (error) {
    return { ok: false, reason: `the public key is invalid: ${error.message}` };
  }
  let ok = false;
  try {
    ok = verifySignature(null, signingPayload(manifest), publicKey, signatureBytes);
  } catch (error) {
    return { ok: false, reason: `signature verification failed: ${error.message}` };
  }
  return ok ? { ok: true } : { ok: false, reason: 'the signature does not match the manifest' };
}

const args = parseArgs(process.argv.slice(2));

if (args.generate) {
  const keyPath = args.generate;
  try {
    mkdirSync(dirname(keyPath), { recursive: true, mode: 0o700 });
    const { publicKey, privateKey } = generateKeyPairSync('ed25519');
    const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' });
    const publicPem = publicKey.export({ type: 'spki', format: 'pem' });
    const publicRaw = publicKey.export({ type: 'spki', format: 'der' }).subarray(-32);
    writeFileSync(keyPath, privatePem, { mode: 0o600 });
    chmodSync(keyPath, 0o600);
    console.log(`Private key written to ${keyPath} (keep it secret; keep it outside both repositories).`);
    console.log('Public key (SPKI PEM):');
    console.log(publicPem);
    console.log('Public key (base64 raw 32 bytes, use for --dart-define=AMETHYST_UPDATE_PUBLIC_KEY):');
    console.log(publicRaw.toString('base64'));
  } catch (error) {
    fail(`Could not generate the key pair: ${error.message}`);
  }
  process.exit(0);
}

if (args.verify) {
  const manifest = readManifest(args._[0]);
  let publicRaw;
  if (args['public-key']) {
    publicRaw = decodePublicKeyBase64(args['public-key']);
  } else if (args.key) {
    publicRaw = rawPublicKeyFromPrivateKey(readPrivateKey(args.key));
  } else {
    fail('Verification needs --public-key <base64 raw 32-byte key> or --key <private-key.pem>.');
  }
  const result = verifyManifestSignature(manifest, publicRaw);
  if (!result.ok) {
    fail(`Signature check failed for ${args._[0]}: ${result.reason}.`);
  }
  console.log(`Signature is valid for ${args._[0]}.`);
  console.log('Public key (base64 raw 32 bytes):');
  console.log(publicRaw.toString('base64'));
  process.exit(0);
}

const manifestPath = args._[0];
if (!manifestPath || !args.key) {
  console.error(
    'Usage: node scripts/sign-update-manifest.mjs <manifest.json> --key <private-key.pem> [--key-id <id>]\n' +
      '       node scripts/sign-update-manifest.mjs --verify <manifest.json> --public-key <base64> | --key <private-key.pem>\n' +
      '       node scripts/sign-update-manifest.mjs --generate <private-key.pem>',
  );
  process.exit(2);
}

const manifest = readManifest(manifestPath);
const privateKey = readPrivateKey(args.key);
const payload = signingPayload(manifest);
const signature = sign(null, payload, privateKey).toString('base64');
const publicRaw = rawPublicKeyFromPrivateKey(privateKey);
manifest.signature = {
  algorithm: 'ed25519',
  keyId: args['key-id'] || 'amethyst-ecos',
  value: signature,
};
try {
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
} catch (error) {
  fail(`Could not write signed manifest ${manifestPath}: ${error.message}`);
}
console.log(`Signed ${manifestPath}`);
console.log('Public key (base64 raw 32 bytes, use for --dart-define=AMETHYST_UPDATE_PUBLIC_KEY):');
console.log(publicRaw.toString('base64'));
