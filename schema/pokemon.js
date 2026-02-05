import mongoose from 'mongoose';

const pokemonSchema = new mongoose.Schema({
    id: {
        type: Number,
        required: true,
        unique: true,
    },
    name: {
        english: {type: String },
        japanese: {type: String },
        chinese: {type: String },
        french: {type: String, required: true},
    },
    type: {
        type: [String],
        required: true,
    },
    base: {
        HP: { type: Number, required: true },
        attack : { type: Number, required: true },
        defense : { type: Number, required: true },
        specialAttack : { type: Number, required: true },
        SpecialDefense : { type: Number, required: true },
        speed : { type: Number, required: true },
    },
    Image: {
        type: String,
        required: true,
    },
});
export default mongoose.model('Pokemon', pokemonSchema);