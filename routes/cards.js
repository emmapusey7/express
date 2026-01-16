const express = require('express');
const router = express.Router();
const cards = require('../models/cards');
const auth = require('../middleware/auth');

// Helper: filter object where card[prop] equals query[prop]
function applyFilters(list, query) {
  const keys = Object.keys(query);
  if (!keys.length) return list;
  return list.filter(item => {
    return keys.every(k => String(item[k] || '').toLowerCase() === String(query[k] || '').toLowerCase());
  });
}

// Public: list all cards
router.get('/', async (req, res) => {
  try {
    const all = await cards.getAll();
    const filtered = applyFilters(all, req.query);
    res.json({ successMessage: 'cards retrieved', cards: filtered });
  } catch (err) {
    res.status(500).json({ errorMessage: 'internal error' });
  }
});

// New endpoints: sets, types, rarities, count, random
router.get('/sets', async (req, res) => {
  try {
    const all = await cards.getAll();
    const sets = Array.from(new Set(all.map(c => c.set).filter(Boolean))).sort();
    res.json({ successMessage: 'sets retrieved', sets });
  } catch (err) {
    res.status(500).json({ errorMessage: 'internal error' });
  }
});

router.get('/types', async (req, res) => {
  try {
    const all = await cards.getAll();
    const types = Array.from(new Set(all.map(c => c.type).filter(Boolean))).sort();
    res.json({ successMessage: 'types retrieved', types });
  } catch (err) {
    res.status(500).json({ errorMessage: 'internal error' });
  }
});

router.get('/rarities', async (req, res) => {
  try {
    const all = await cards.getAll();
    const rarities = Array.from(new Set(all.map(c => c.rarity).filter(Boolean))).sort();
    res.json({ successMessage: 'rarities retrieved', rarities });
  } catch (err) {
    res.status(500).json({ errorMessage: 'internal error' });
  }
});

router.get('/count', async (req, res) => {
  try {
    const all = await cards.getAll();
    res.json({ successMessage: 'card count retrieved', count: all.length });
  } catch (err) {
    res.status(500).json({ errorMessage: 'internal error' });
  }
});

router.get('/random', async (req, res) => {
  try {
    const all = await cards.getAll();
    if (!all || !all.length) return res.status(404).json({ errorMessage: 'no cards available' });
    const idx = Math.floor(Math.random() * all.length);
    res.json({ successMessage: 'random card retrieved', card: all[idx] });
  } catch (err) {
    res.status(500).json({ errorMessage: 'internal error' });
  }
});

// Public: get one
router.get('/:id', async (req, res) => {
  try {
    const card = await cards.getById(req.params.id);
    if (!card) return res.status(404).json({ errorMessage: 'card not found' });
    res.json({ successMessage: 'card retrieved', card });
  } catch (err) {
    res.status(500).json({ errorMessage: 'internal error' });
  }
});

// Protected create endpoint
router.post('/create', auth.requireAuth, async (req, res) => {
  try {
    const payload = req.body;
    if (!payload.name || !payload.rarity) return res.status(400).json({ errorMessage: 'name and rarity required' });
    const created = await cards.create(payload, req.user);
    res.status(201).json({ successMessage: 'card created', card: created });
  } catch (err) {
    if (String(err.message).includes('id already exists')) return res.status(409).json({ errorMessage: 'id already exists' });
    if (String(err.message).includes('invalid id')) return res.status(400).json({ errorMessage: 'invalid id' });
    res.status(500).json({ errorMessage: 'internal error' });
  }
});

// Protected: update a card (only owner)
router.put('/:id', auth.requireAuth, async (req, res) => {
  try {
    const card = await cards.getById(req.params.id);
    if (!card) return res.status(404).json({ errorMessage: 'card not found' });
    if (card.ownerId !== req.user.id) return res.status(403).json({ errorMessage: 'forbidden' });
    const updated = await cards.update(req.params.id, req.body);
    res.json({ successMessage: 'card updated', card: updated });
  } catch (err) {
    if (String(err.message).includes('id conflict') || String(err.message).includes('changing id')) return res.status(400).json({ errorMessage: err.message });
    res.status(500).json({ errorMessage: 'internal error' });
  }
});

// Protected: delete a card (only owner)
router.delete('/:id', auth.requireAuth, async (req, res) => {
  try {
    const card = await cards.getById(req.params.id);
    if (!card) return res.status(404).json({ errorMessage: 'card not found' });
    if (card.ownerId !== req.user.id) return res.status(403).json({ errorMessage: 'forbidden' });
    const ok = await cards.remove(req.params.id);
    if (!ok) return res.status(500).json({ errorMessage: 'delete failed' });
    res.json({ successMessage: 'card deleted', card });
  } catch (err) {
    res.status(500).json({ errorMessage: 'internal error' });
  }
});

module.exports = router;
