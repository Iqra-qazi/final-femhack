import mongoose from "mongoose";
import "./env.js";

const mongoUri = process.env.MONGODB_URI?.trim();
if (!mongoUri) {
    throw new Error("MONGODB_URI is required to connect to MongoDB.");
}

const cache = globalThis.__bluebirdMongooseCache || {
    connection: null,
    promise: null
};
globalThis.__bluebirdMongooseCache = cache;

async function connectDB() {
    if (cache.connection && mongoose.connection.readyState === 1) {
        return cache.connection;
    }

    if (mongoose.connection.readyState === 2 && cache.promise) {
        return cache.promise;
    }

    cache.connection = null;
    cache.promise = mongoose.connect(mongoUri)
        .then((connection) => {
            cache.connection = connection;
            return connection;
        })
        .catch((error) => {
            cache.promise = null;
            throw error;
        });

    return cache.promise;
}

export default connectDB;
