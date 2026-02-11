import express from 'express';
import pokemon from './schema/pokemon.js';

import './connect.js';

const app = express();

// Middleware pour parser le JSON
app.use(express.json());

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





app.delete('/pokemons/:id', async (req, res) => {
  try {
    const pokeId = parseInt(req.params.id, 10);
    const deletedPokemon = await pokemon.findOneAndDelete({ id: pokeId });
    
    if (deletedPokemon) {
      res.json({message: 'Pokemon deleted successfully', pokemon: deletedPokemon });
    }else {
      res.status(404).json({ error: 'Pokemon not found'}); 
    }
  } catch (error) {
    console.error('Error deleting pokemon:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
})




app.use(express.json()); 
app.use(express.urlencoded({ extended: true }));
app.put('/pokemons/:id', async (req, res) => {
  try{
    const pokeId = parseInt(req.params.id, 10);
    const updatedData = req.body; // Assurez-vous que le corps de la requête contient les données à mettre à jour
    const updatedPokemon = await pokemon.findOneAndUpdate({ id: pokeId }, updatedData, { new: true });

    if (updatedPokemon) {
      res.json({message: 'Pokemon updated successfully', pokemon: updatedPokemon });
    } else {
      res.status(404).json({ error: 'Pokemon not found' });
    }
  } catch (error) {
    console.error('Error updating pokemon:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});




app.use(express.json());       // Pour parser application/json
app.use(express.urlencoded({ extended: true })); // Pour parser application/x-www-form-urlencoded
app.post('/pokemons',express.json(), async (req, res) => {
  try {
    const newPokemonData = req.body;

    // ✅ Validation des champs obligatoires
    if (!newPokemonData.name?.french) {
      return res.status(400).json({ error: 'French name is required' });
    }

    if (!newPokemonData.type || newPokemonData.type.length === 0) {
      return res.status(400).json({ error: 'At least one type is required' });
    }

    if (!newPokemonData.base) {
      return res.status(400).json({ error: 'Base stats are required' });
    }

    if (!newPokemonData.image) {
      return res.status(400).json({ error: 'Image URL is required' });
    }

    // 🔢 Générer automatiquement un ID unique
    const lastPokemon = await pokemon.findOne().sort({ id: -1 });
    const newId = lastPokemon ? lastPokemon.id + 1 : 1;

    // 🆕 Créer le nouveau Pokémon
    const newPokemon = new pokemon({
      id: newId,
      name: {
        english: newPokemonData.name.english || '',
        japanese: newPokemonData.name.japanese || '',
        chinese: newPokemonData.name.chinese || '',
        french: newPokemonData.name.french,
      },
      type: newPokemonData.type,
      base: {
        HP: newPokemonData.base.HP,
        Attack: newPokemonData.base.Attack,
        Defense: newPokemonData.base.Defense,
        SpecialAttack: newPokemonData.base.SpecialAttack,
        SpecialDefense: newPokemonData.base.SpecialDefense,
        Speed: newPokemonData.base.Speed,
      },
      image: newPokemonData.image,
    });

    // 💾 Sauvegarder dans la base de données
    const savedPokemon = await newPokemon.save();

    res.status(201).json({
      message: 'Pokemon created successfully',
      pokemon: savedPokemon
    });

  } catch (error) {
    console.error('Error creating pokemon:', error);
    
    // Gestion des erreurs de validation Mongoose
    if (error.name === 'ValidationError') {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.message 
      });
    }

    // Gestion des erreurs de duplication (ID unique)
    if (error.code === 11000) {
      return res.status(409).json({ 
        error: 'Pokemon with this ID already exists' 
      });
    }

    res.status(500).json({ error: 'Internal Server Error' });
  }
});




console.log('Server is set up. Ready to start listening on a port.');

app.listen(3000, () => {
  console.log('Server is running on <http://localhost:3000>');
});