require('dotenv').config();
const express = require('express');
const path = require('path');
const authRoutes = require('./routes/auth');
const cardRoutes = require('./routes/cards');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, 'Public')));

app.use('/auth', authRoutes);
app.use('/cards', cardRoutes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'Public', 'index.html'));
});

// 404 handler
app.use((req, res, next) => {
  const err = new Error('not found');
  err.statusCode = 404;
  next(err);
});

// Error handler
app.use((err, req, res, next) => {
  const status = err.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const isClientError = status >= 400 && status < 500;
  const payload = {
    message: err.message || (isClientError ? 'bad request' : 'internal server error')
  };
  // Use errorMessage for 4xx and serverError for 5xx to match earlier conventions
  if (status >= 500) payload.serverError = payload.message;
  if (status >= 400 && status < 500) payload.clientError = payload.message;
  res.status(status).json(payload);
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
