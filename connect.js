import  mongoose from 'mongoose';

//mongodb://localhost:27017
const connectDB = async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/pokemon-collection');
    console.log('Connected to MongoDB successfully!');
    } catch (error) {
      console.error('Error connecting to MongoDB:', error);
        process.exit(1);

    }
};

connectDB();