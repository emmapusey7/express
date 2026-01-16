const path = require('path');
const { readJson, writeJson } = require('./db');

const FILE = path.join(__dirname, '..', 'data', 'cards.json');

async function getAll() {
  return await readJson(FILE);
}

async function getById(id) {
  const all = await readJson(FILE);
  return all.find(c => String(c.id) === String(id)) || null;
}

async function create(payload, user) {
  const all = await readJson(FILE);
  // If caller provided an id, ensure it's unique
  let id;
  if (payload.id !== undefined && payload.id !== null) {
    id = Number(payload.id);
    if (Number.isNaN(id)) throw new Error('invalid id');
    const exists = all.find(c => Number(c.id) === id);
    if (exists) throw new Error('id already exists');
  } else {
    id = (all.length ? Math.max(...all.map(c => Number(c.id))) : 0) + 1;
  }

  const now = new Date().toISOString();
  const card = {
    id,
    name: payload.name,
    rarity: payload.rarity,
    type: payload.type || payload.cardType || 'Unknown',
    set: payload.set || 'Unknown',
    attack: payload.attack || 0,
    defense: payload.defense || 0,
    text: payload.text || '',
    ownerId: user.id,
    ownerName: user.username,
    createdAt: now,
    updatedAt: now
  };
  all.push(card);
  await writeJson(FILE, all);
  return card;
}

async function update(id, payload) {
  const all = await readJson(FILE);
  const idx = all.findIndex(c => String(c.id) === String(id));
  if (idx === -1) return null;
  const card = all[idx];
  // Prevent changing the id to another value
  if (payload.id !== undefined && String(payload.id) !== String(id)) {
    // If different id supplied, ensure it doesn't collide
    const conflict = all.find(c => String(c.id) === String(payload.id));
    if (conflict) throw new Error('id conflict');
    // If no conflict, disallow changing id to keep references consistent
    throw new Error('changing id is not allowed');
  }
  const updated = Object.assign({}, card, {
    name: payload.name !== undefined ? payload.name : card.name,
    rarity: payload.rarity !== undefined ? payload.rarity : card.rarity,
    type: payload.type !== undefined ? payload.type : card.type,
    set: payload.set !== undefined ? payload.set : card.set,
    attack: payload.attack !== undefined ? payload.attack : card.attack,
    defense: payload.defense !== undefined ? payload.defense : card.defense,
    text: payload.text !== undefined ? payload.text : card.text,
    updatedAt: new Date().toISOString()
  });
  all[idx] = updated;
  await writeJson(FILE, all);
  return updated;
}

async function remove(id) {
  const all = await readJson(FILE);
  const idx = all.findIndex(c => String(c.id) === String(id));
  if (idx === -1) return false;
  all.splice(idx, 1);
  await writeJson(FILE, all);
  return true;
}

module.exports = { getAll, getById, create, update, remove };
