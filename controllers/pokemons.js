import pokemon from '../schema/pokemon.js';

/** GET /pokemons/list - Liste légère pour la comparaison */
export const getList = async (req, res) => {
  try {
    const list = await pokemon
      .find()
      .sort({ id: 1 })
      .select('id name type base image')
      .limit(500)
      .lean();
    res.json(list);
  } catch (error) {
    console.error('Error fetching pokemons list:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

/** GET /pokemons/random - Un pokemon aléatoire (Discover) */
export const getRandom = async (req, res) => {
  try {
    const count = await pokemon.countDocuments();
    if (count === 0) return res.status(404).json({ error: 'No pokemon' });
    const skip = Math.floor(Math.random() * count);
    const one = await pokemon.findOne().skip(skip).lean();
    res.json(one);
  } catch (error) {
    console.error('Error fetching random pokemon:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

/** GET /pokemons/:id - Un pokemon par id */
export const getById = async (req, res) => {
  try {
    const pokeId = parseInt(req.params.id, 10);
    if (isNaN(pokeId)) {
      return res.status(400).json({ error: 'Invalid pokemon id' });
    }
    const poke = await pokemon.findOne({ id: pokeId });
    if (!poke) {
      return res.status(404).json({ error: 'Pokemon not found' });
    }
    res.json(poke);
  } catch (error) {
    console.error('Error fetching pokemon:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

/** GET /pokemons - Liste paginée */
export const getPokemons = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;

    const total = await pokemon.countDocuments();
    const pokemons = await pokemon
      .find()
      .sort({ id: 1 })
      .skip(skip)
      .limit(limit);

    res.json({
      results: pokemons,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching pokemons:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

/** GET /pokemonss - Recherche (search, type) - garde l’URL pour le front */
export const getSearch = async (req, res) => {
  try {
    const searchTerm = req.query.search;
    const typeFilter = req.query.type;

    let poke;

    if (searchTerm) {
      if (!isNaN(searchTerm)) {
        const pokeId = parseInt(searchTerm, 10);
        poke = await pokemon.findOne({ id: pokeId });
      }
      if (!poke) {
        poke = await pokemon.find({
          $or: [
            { 'name.english': { $regex: searchTerm, $options: 'i' } },
            { 'name.french': { $regex: searchTerm, $options: 'i' } },
            { 'name.japanese': { $regex: searchTerm, $options: 'i' } },
            { 'name.chinese': { $regex: searchTerm, $options: 'i' } },
          ],
        });
      }
    } else if (typeFilter) {
      poke = await pokemon.find({ type: typeFilter });
    }

    if (poke) {
      res.json(poke);
    } else {
      res.status(404).json({ error: 'Pokemon not found' });
    }
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
};

/** POST /pokemons/upload - Upload image, retourne l’URL */
export const uploadImage = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided' });
  }
  const baseUrl = 'http://localhost:3000';
  const imageUrl = `${baseUrl}/assets/pokemons/custom/${req.file.filename}`;
  res.status(201).json({ imageUrl });
};

/** DELETE /pokemons/:id */
export const deletePokemon = async (req, res) => {
  try {
    const pokeId = parseInt(req.params.id, 10);
    const deletedPokemon = await pokemon.findOneAndDelete({ id: pokeId });

    if (deletedPokemon) {
      res.json({ message: 'Pokemon deleted successfully', pokemon: deletedPokemon });
    } else {
      res.status(404).json({ error: 'Pokemon not found' });
    }
  } catch (error) {
    console.error('Error deleting pokemon:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

/** PUT /pokemons/:id */
export const updatePokemon = async (req, res) => {
  try {
    const pokeId = parseInt(req.params.id, 10);
    const updatedData = req.body;
    const updatedPokemon = await pokemon.findOneAndUpdate(
      { id: pokeId },
      updatedData,
      { new: true }
    );

    if (updatedPokemon) {
      res.json({ message: 'Pokemon updated successfully', pokemon: updatedPokemon });
    } else {
      res.status(404).json({ error: 'Pokemon not found' });
    }
  } catch (error) {
    console.error('Error updating pokemon:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

/** POST /pokemons - Créer un pokemon */
export const createPokemon = async (req, res) => {
  try {
    const newPokemonData = req.body;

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

    const lastPokemon = await pokemon.findOne().sort({ id: -1 });
    const newId = lastPokemon ? lastPokemon.id + 1 : 1;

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

    const savedPokemon = await newPokemon.save();

    res.status(201).json({
      message: 'Pokemon created successfully',
      pokemon: savedPokemon,
    });
  } catch (error) {
    console.error('Error creating pokemon:', error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.message,
      });
    }
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'Pokemon with this ID already exists',
      });
    }
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
