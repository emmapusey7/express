const fs = require('fs').promises;
const path = require('path');

// Per-file write queue to serialize writes and avoid race conditions
const writeLocks = new Map();

async function readJson(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    if (err && err.code === 'ENOENT') return [];
    // Propagate parsing and other errors so caller can handle them
    throw err;
  }
}

async function writeJson(filePath, data) {
  // Ensure parent directory exists
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });

  const tempPath = filePath + '.tmp.' + Date.now() + '.' + Math.random().toString(36).slice(2,8);

  async function doWrite() {
    try {
      // Write to a temp file first
      await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
      // Atomically replace the target file
      await fs.rename(tempPath, filePath);
    } catch (err) {
      // Attempt to cleanup temp file on error
      try { await fs.unlink(tempPath); } catch (e) { /* ignore */ }
      throw err;
    }
  }

  // Serialize writes per file to avoid concurrent rename/write races
  const previous = writeLocks.get(filePath) || Promise.resolve();
  const current = previous.then(doWrite, doWrite);
  writeLocks.set(filePath, current);
  // Clean up the lock when done (only remove if it's still the same promise)
  current.finally(() => {
    if (writeLocks.get(filePath) === current) writeLocks.delete(filePath);
  });

  return current;
}

module.exports = { readJson, writeJson };
