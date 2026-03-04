const express = require('express')
require('dotenv').config();
console.log("--- DEBUG ENV ---");
console.log("MONGO_URI présente ?", !!process.env.MONGO_URI);
console.log(process.env.MONGO_URI);
const cors = require('cors')
const mongoose = require('mongoose');
const bodyParser = require('body-parser');

const app = express()

app.use(cors())
app.use(express.static('public'))
app.use(bodyParser.urlencoded({ extended: false })); // Pour lire les données des formulaires

// Connexion à MongoDB (ajoutez votre MONGO_URI dans le fichier .env)
mongoose.connect(process.env.MONGO_URI);
// Définition des Schémas
const userSchema = new mongoose.Schema({
  username: { type: String, required: true }
});

const exerciseSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  description: String,
  duration: Number,
  date: Date
});

const User = mongoose.model('User', userSchema);
const Exercise = mongoose.model('Exercise', exerciseSchema);

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html')
});

// 1. Créer un nouvel utilisateur
app.post('/api/users', async (req, res) => {
  const newUser = new User({ username: req.body.username });
  try {
    const user = await newUser.save();
    res.json({ username: user.username, _id: user._id });
  } catch (err) { res.send("Erreur lors de la création") }
});

// 2. Obtenir la liste de tous les utilisateurs
app.get('/api/users', async (req, res) => {
  const users = await User.find({});
  res.json(users);
});

// 3. Ajouter un exercice
app.post('/api/users/:_id/exercises', async (req, res) => {
  const { description, duration, date } = req.body;
  const userId = req.params._id;
  
  try {
    const user = await User.findById(userId);
    if (!user) return res.send("Utilisateur non trouvé");

    const exerciseObj = new Exercise({
      userId,
      description,
      duration: parseInt(duration),
      date: date ? new Date(date) : new Date()
    });

    const exercise = await exerciseObj.save();
    res.json({
      username: user.username,
      description: exercise.description,
      duration: exercise.duration,
      date: exercise.date.toDateString(), // Format demandé : Mon Jan 01 1990
      _id: user._id
    });
  } catch (err) { res.send("Erreur lors de l'ajout de l'exercice") }
});

// 4. Obtenir les logs d'exercices d'un utilisateur
app.get('/api/users/:_id/logs', async (req, res) => {
  const { from, to, limit } = req.query;
  const userId = req.params._id;

  try {
    const user = await User.findById(userId);
    if (!user) return res.send("Utilisateur non trouvé");

    let filter = { userId };
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) filter.date.$lte = new Date(to);
    }

    let query = Exercise.find(filter).limit(parseInt(limit) || 0);
    const exercises = await query.exec();

    const log = exercises.map(e => ({
      description: e.description,
      duration: e.duration,
      date: e.date.toDateString()
    }));

    res.json({
      username: user.username,
      count: exercises.length,
      _id: user._id,
      log: log
    });
  } catch (err) { res.send("Erreur lors de la récupération des logs") }
});

const listener = app.listen(process.env.PORT, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})