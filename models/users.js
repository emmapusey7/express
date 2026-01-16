const path = require('path');
const { readJson, writeJson } = require('./db');
const bcrypt = require('bcryptjs');

const FILE = path.join(__dirname, '..', 'data', 'users.json');

async function findByUsername(username) {
  const all = await readJson(FILE);
  return all.find(u => u.username === username) || null;
}

async function createUser({ username, password }) {
  const all = await readJson(FILE);
  const id = (all.length ? Math.max(...all.map(u => u.id)) : 0) + 1;
  const hash = await bcrypt.hash(password, 10);
  const user = { id, username, passwordHash: hash };
  all.push(user);
  await writeJson(FILE, all);
  return { id: user.id, username: user.username };
}

async function verifyPassword(user, password) {
  return bcrypt.compare(password, user.passwordHash);
}

module.exports = { findByUsername, createUser, verifyPassword };
