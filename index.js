import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

import pokemonRoutes from './routes/pokemons.js';
import * as pokemonControllers from './controllers/pokemons.js';
import './connect.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// CORS - avant le reste
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());
app.use('/assets', express.static(path.join(__dirname, 'assets')));

// Route racine
app.get('/', (req, res) => {
  res.send('Hello, World!');
});

// Routes pokemons (structure comme pokemon_groupe_2_backend)
app.use('/pokemons', pokemonRoutes);

// Recherche : le front utilise /pokemonss (conservé pour compatibilité)
app.get('/pokemonss', pokemonControllers.getSearch);

console.log('Server is set up. Ready to start listening on a port.');

app.listen(3000, () => {
  console.log('Server is running on http://localhost:3000');
});
