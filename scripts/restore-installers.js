'use strict';

const { createHash } = require('node:crypto');
const { mkdir, open, readFile, rename, rm } = require('node:fs/promises');
const { join } = require('node:path');
const installers = require('../installer-parts/manifest.json');

const root = join(__dirname, '..');
const downloads = join(root, 'downloads');

async function restoreInstaller({ name, folder, parts, sha256 }) {
  const destination = join(downloads, name);
  const temporary = `${destination}.tmp`;
  const hash = createHash('sha256');

  try {
    const output = await open(temporary, 'w');
    try {
      for (const part of parts) {
        const bytes = await readFile(join(root, 'installer-parts', folder, part));
        hash.update(bytes);
        await output.writeFile(bytes);
      }
    } finally {
      await output.close();
    }

    if (hash.digest('hex') !== sha256) throw new Error(`Checksum mismatch for ${name}`);
    await rename(temporary, destination);
  } finally {
    await rm(temporary, { force: true });
  }
}

async function main() {
  await mkdir(downloads, { recursive: true });
  for (const installer of installers) await restoreInstaller(installer);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
