# tp-back-final-DIMI-25

Backend API Pokémon (Express + MongoDB), restructuré avec une architecture **controllers / routes / middleware**.

## Structure du projet

```
tp-back-final-DIMI-25/
├── index.js              # Point d’entrée : CORS, JSON, static, montage des routes
├── connect.js            # Connexion MongoDB
├── package.json
├── schema/
│   └── pokemon.js        # Modèle Mongoose Pokémon
├── data/                 # Données / scripts (ex. generatePokemonsJson.js)
├── controllers/
│   └── pokemons.js       # Logique métier : liste, pagination, recherche, CRUD, upload
├── middleware/
│   └── upload.js         # Multer : upload d’images (assets/pokemons/custom)
└── routes/
    └── pokemons.js       # Définition des routes et liaison avec les controllers
```

- **Pas de middleware d’authentification** : les routes ne sont pas protégées par JWT.
- Les images uploadées sont servies via `/assets`.

## Lancer le projet

```bash
npm install
npm run dev
```

Le serveur écoute sur **http://localhost:3000**.

## API

| Méthode | Route | Description |
|--------|--------|-------------|
| GET | `/` | Hello World |
| GET | `/pokemons` | Liste paginée (query: `page`) |
| GET | `/pokemons/list` | Liste légère pour la comparaison |
| GET | `/pokemons/random` | Un Pokémon aléatoire (Discover) |
| GET | `/pokemons/:id` | Un Pokémon par id |
| GET | `/pokemonss` | Recherche (query: `search`, `type`) |
| POST | `/pokemons` | Créer un Pokémon |
| POST | `/pokemons/upload` | Upload d’image (multipart, champ `image`) → retourne `imageUrl` |
| PUT | `/pokemons/:id` | Modifier un Pokémon |
| DELETE | `/pokemons/:id` | Supprimer un Pokémon |

## Changelog

- **Restructuration** : séparation en `controllers/`, `routes/`, `middleware/` (sur le modèle pokemon_groupe_2_backend).
- **Middleware** : seul `upload.js` est utilisé (Multer) ; pas de fichier `auth.js` dans ce projet.
