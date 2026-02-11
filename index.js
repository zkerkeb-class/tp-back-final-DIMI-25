import express from "express";
import multer from "multer";
import pokemon from "./schema/pokemon.js";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import "./connect.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

const customDir = path.join(__dirname, "assets", "pokemons", "custom");
if (!fs.existsSync(customDir)) {
  fs.mkdirSync(customDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, customDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".png";
    const safe = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}${ext}`;
    cb(null, safe);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = /\.(jpe?g|png|gif|webp)$/i.test(file.originalname);
    if (allowed) cb(null, true);
    else cb(new Error("Only images (jpg, png, gif, webp) are allowed"));
  },
});

// CORS middleware FIRST - before everything else
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

// Middleware pour parser le JSON
app.use(express.json());
app.use("/assets", express.static(path.join(__dirname, "assets")));


app.get("/", (req, res) => {
  res.send("Hello, World!");
});

// List all pokemon (for compare feature) - must be before /pokemons/:id
app.get("/pokemons/list", async (req, res) => {
  try {
    const list = await pokemon.find().sort({ id: 1 }).select("id name type base image").limit(500).lean();
    res.json(list);
  } catch (error) {
    console.error("Error fetching pokemons list:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// One random pokemon (for "Discover" feature)
app.get("/pokemons/random", async (req, res) => {
  try {
    const count = await pokemon.countDocuments();
    if (count === 0) return res.status(404).json({ error: "No pokemon" });
    const skip = Math.floor(Math.random() * count);
    const one = await pokemon.findOne().skip(skip).lean();
    res.json(one);
  } catch (error) {
    console.error("Error fetching random pokemon:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Get single pokemon by id
app.get("/pokemons/:id", async (req, res) => {
  try {
    const pokeId = parseInt(req.params.id, 10);
    if (isNaN(pokeId)) {
      return res.status(400).json({ error: "Invalid pokemon id" });
    }
    const poke = await pokemon.findOne({ id: pokeId });
    if (!poke) {
      return res.status(404).json({ error: "Pokemon not found" });
    }
    res.json(poke);
  } catch (error) {
    console.error("Error fetching pokemon:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Upload image from PC (returns URL to use in POST /pokemons)
app.post("/pokemons/upload", (req, res, next) => {
  upload.single("image")(req, res, (err) => {
    if (err) {
      if (err.message) return res.status(400).json({ error: err.message });
      return res.status(500).json({ error: "Upload failed" });
    }
    if (!req.file) {
      return res.status(400).json({ error: "No image file provided" });
    }
    const baseUrl = "http://localhost:3000";
    const imageUrl = `${baseUrl}/assets/pokemons/custom/${req.file.filename}`;
    res.status(201).json({ imageUrl });
  });
});

app.get("/pokemons", async (req, res) => {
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
      results: pokemons,
      pagination: {
        page: page,
        limit: limit,
        total: total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Error fetching pokemons:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
})

app.get("/pokemonss", async (req, res) => {
  try {
    const searchTerm = req.query.search;
    const typeFilter = req.query.type;
    console.log("Searching for pokemon:", searchTerm, "with type:", typeFilter);
    
    let poke;
    
    if (searchTerm) {
       // D"abord, chercher par ID si c"est un nombre
    if (!isNaN(searchTerm)) {
      const pokeId = parseInt(searchTerm, 10);
      poke = await pokemon.findOne({ id: pokeId });
    }
    
    // Si pas trouvé par ID, chercher par nom (toutes les langues)
    if (!poke) {
      poke = await pokemon.find({
        $or: [
          { "name.english": { $regex: searchTerm, $options: "i" } },
          { "name.french": { $regex: searchTerm, $options: "i" } },
          { "name.japanese": { $regex: searchTerm, $options: "i" } },
          { "name.chinese": { $regex: searchTerm, $options: "i" } }
        ]
      });//.limit(20);
    }
  } else if (typeFilter) {
    poke = await pokemon.find({ type: typeFilter });
  }

    console.log("Found pokemon:", poke);
    
    if (poke) {
      res.json(poke);
    } else {
      res.status(404).json({ error: "Pokemon not found" });
    }
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});





app.delete("/pokemons/:id", async (req, res) => {
  try {
    const pokeId = parseInt(req.params.id, 10);
    const deletedPokemon = await pokemon.findOneAndDelete({ id: pokeId });
    
    if (deletedPokemon) {
      res.json({message: "Pokemon deleted successfully", pokemon: deletedPokemon });
    }else {
      res.status(404).json({ error: "Pokemon not found"}); 
    }
  } catch (error) {
    console.error("Error deleting pokemon:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
})




app.put("/pokemons/:id", async (req, res) => {
  try{
    const pokeId = parseInt(req.params.id, 10);
    const updatedData = req.body; // Assurez-vous que le corps de la requête contient les données à mettre à jour
    const updatedPokemon = await pokemon.findOneAndUpdate({ id: pokeId }, updatedData, { new: true });

    if (updatedPokemon) {
      res.json({message: "Pokemon updated successfully", pokemon: updatedPokemon });
    } else {
      res.status(404).json({ error: "Pokemon not found" });
    }
  } catch (error) {
    console.error("Error updating pokemon:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});




app.post("/pokemons", async (req, res) => {
  try {
    const newPokemonData = req.body;

    // ✅ Validation des champs obligatoires
    if (!newPokemonData.name?.french) {
      return res.status(400).json({ error: "French name is required" });
    }

    if (!newPokemonData.type || newPokemonData.type.length === 0) {
      return res.status(400).json({ error: "At least one type is required" });
    }

    if (!newPokemonData.base) {
      return res.status(400).json({ error: "Base stats are required" });
    }

    if (!newPokemonData.image) {
      return res.status(400).json({ error: "Image URL is required" });
    }

    // 🔢 Générer automatiquement un ID unique
    const lastPokemon = await pokemon.findOne().sort({ id: -1 });
    const newId = lastPokemon ? lastPokemon.id + 1 : 1;

    // 🆕 Créer le nouveau Pokémon
    const newPokemon = new pokemon({
      id: newId,
      name: {
        english: newPokemonData.name.english || "",
        japanese: newPokemonData.name.japanese || "",
        chinese: newPokemonData.name.chinese || "",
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
      message: "Pokemon created successfully",
      pokemon: savedPokemon
    });

  } catch (error) {
    console.error("Error creating pokemon:", error);
    
    // Gestion des erreurs de validation Mongoose
    if (error.name === "ValidationError") {
      return res.status(400).json({ 
        error: "Validation failed", 
        details: error.message 
      });
    }

    // Gestion des erreurs de duplication (ID unique)
    if (error.code === 11000) {
      return res.status(409).json({ 
        error: "Pokemon with this ID already exists" 
      });
    }

    res.status(500).json({ error: "Internal Server Error" });
  }
});




console.log("Server is set up. Ready to start listening on a port.");

app.listen(3000, () => {
  console.log("Server is running on <http://localhost:3000>");
});