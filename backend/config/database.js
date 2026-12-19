const mongoose = require("mongoose");

let usingMongo = false;

async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri || !uri.trim()) {
    usingMongo = false;
    console.log(
      "MONGODB_URI not set — running with in-memory store (zero-cost development mode)."
    );
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    usingMongo = true;
    console.log("Connected to MongoDB successfully.");
    return true;
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    if (process.env.NODE_ENV === "production") {
      throw err;
    }
    usingMongo = false;
    console.warn("Falling back to in-memory store for local development.");
    return false;
  }
}

function isUsingMongo() {
  return usingMongo && mongoose.connection.readyState === 1;
}

module.exports = { connectDatabase, isUsingMongo };
