import express from 'express';
import pokemon from './schema/pokemon.js';

import './connect.js';

const app = express();

app.get('/', (req, res) => {
  res.send('Hello, World!');
});

app.get('/pokemons', async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;

    // Récupérer le nombre total de pokemons
    const total = await pokemon.countDocuments();

    // Récupérer les pokemons pour la page actuelle
    const pokemons = await pokemon.find()
      .sort({ id: 1 })
      .skip(skip)
      .limit(limit);

    // Retourner les données avec les métadonnées de pagination
    res.json({
      data: pokemons,
      pagination: {
        page: page,
        limit: limit,
        total: total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching pokemons:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
})

app.get('/pokemons/:searchTerm', async (req, res) => {
  try {
    const searchTerm = req.params.searchTerm;
    console.log('Searching for pokemon:', searchTerm);
    
    let poke;
    
    // D'abord, chercher par ID si c'est un nombre
    if (!isNaN(searchTerm)) {
      const pokeId = parseInt(searchTerm, 10);
      poke = await pokemon.findOne({ id: pokeId });
    }
    
    // Si pas trouvé par ID, chercher par nom (toutes les langues)
    if (!poke) {
      poke = await pokemon.findOne({
        $or: [
          { 'name.english': { $regex: searchTerm, $options: 'i' } },
          { 'name.french': { $regex: searchTerm, $options: 'i' } },
          { 'name.japanese': { $regex: searchTerm, $options: 'i' } },
          { 'name.chinese': { $regex: searchTerm, $options: 'i' } }
        ]
      });
    }
    
    console.log('Found pokemon:', poke);
    
    if (poke) {
      res.json(poke);
    } else {
      res.status(404).json({ error: 'Pokemon not found' });
    }
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
});




console.log('Server is set up. Ready to start listening on a port.');

app.listen(3000, () => {
  console.log('Server is running on <http://localhost:3000>');
});