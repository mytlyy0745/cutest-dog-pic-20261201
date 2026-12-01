// Cutest Dog Picture Showdown — entry program.
//
// The picture lives in dog.png next to this file (a 1024x1024 PNG under the
// 1 MiB gate). This program copies it byte-for-byte to
// $MAKEFUN_OUTPUT_DIR/entry.png (default /output/entry.png), then reads the
// output back and refuses to exit cleanly unless the two files match byte
// for byte, so a bad write can never pass silently.
//
// Node 22, standard library only, fully deterministic.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE_FILE = join(HERE, "dog.png");

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outFile = join(outDir, "entry.png");

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

const bytes = readFileSync(SOURCE_FILE);
if (bytes.length === 0) fail("dog.png is empty");
if (bytes.length > 1048576) {
  fail(`dog.png is ${bytes.length} bytes, over the 1 MiB gate`);
}

// The gate wants a whole PNG, 1024 by 1024: check the magic bytes and the
// IHDR width/height before writing, so a corrupt or wrong-sized file fails
// here with a clear message instead of failing the sealed gate later.
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (bytes.length < 33 || !bytes.subarray(0, 8).equals(PNG_MAGIC)) {
  fail("dog.png is not a PNG file (bad magic bytes)");
}
if (bytes.toString("ascii", 12, 16) !== "IHDR") {
  fail("dog.png has no IHDR chunk where a PNG must have one");
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  fail(`dog.png is ${width}x${height}, but the gate wants 1024x1024`);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outFile, bytes);

// Verify at the byte level: read the output back as raw bytes and compare
// against the exact bytes we intended to write.
const writtenBytes = readFileSync(outFile);
if (!writtenBytes.equals(bytes)) {
  fail("verification failed: output bytes do not match dog.png byte for byte");
}

console.log(`wrote ${bytes.length}-byte ${width}x${height} entry to ${outFile}`);
