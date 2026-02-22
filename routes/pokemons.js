import { Router } from 'express';
import * as pokemonControllers from '../controllers/pokemons.js';
import upload from '../middleware/upload.js';

const router = Router();

// Routes spécifiques avant /:id pour ne pas être capturées par le paramètre
router.get('/list', pokemonControllers.getList);
router.get('/random', pokemonControllers.getRandom);

router.post('/upload', (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      if (err.message) return res.status(400).json({ error: err.message });
      return res.status(500).json({ error: 'Upload failed' });
    }
    pokemonControllers.uploadImage(req, res);
  });
});

// Liste paginée
router.get('/', pokemonControllers.getPokemons);

// Un pokemon par id
router.get('/:id', pokemonControllers.getById);

router.delete('/:id', pokemonControllers.deletePokemon);
router.put('/:id', pokemonControllers.updatePokemon);
router.post('/', pokemonControllers.createPokemon);

export default router;
