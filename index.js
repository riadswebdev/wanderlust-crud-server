require("dotenv").config();
const express = require("express");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const cors = require("cors");

const app = express();
const port = process.env.PORT || 9000;

app.use(cors());
app.use(express.json());

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error("Missing MONGO_URI in .env");
  process.exit(1);
}

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

app.get("/", (req, res) => {
  res.send("Hello, World!");
});

const verifyToken = (req, res, next) => {
  const token = req.headers?.authorization;
  console.log(token);
};

async function startServer() {
  try {
    await client.connect();

    // const collection = client.db("wanderlust").collection("destinations");
    const db = client.db("wanderlust");
    const destinationCollection = db.collection("destinations");
    const bookingCollection = db.collection("bookings");

    // add data in booking collection
    app.post("/booking", async (req, res) => {
      try {
        const bookingData = req.body;
        const result = await bookingCollection.insertOne(bookingData);
        res
          .status(201)
          .json({ message: "Booking Success", id: result.insertedId });
      } catch (err) {
        console.error("Error adding booking data:", err);
        res.status(500).json({ error: "Failed to fetch booking data" });
      }
    });

    // get single data from booking collection
    app.get("/booking/:userId", verifyToken, async (req, res) => {
      try {
        const { userId } = req.params;
        const result = await bookingCollection.find({ userId }).toArray();
        if (result.length === 0) {
          return res.status(200).json({
            message: "No booking data found",
            data: [],
          });
        }
        res
          .status(200)
          .json({ message: "Booking data fetched successfully", data: result });
      } catch (err) {
        console.error("Error fetching Booking data", err);
        res.status(500).json({ error: "Failed to fetch booking data" });
      }
    });

    // delete data from booking collection
    app.delete("/booking/:bookingId", async (req, res) => {
      try {
        const { bookingId } = req.params;
        if (!ObjectId.isValid(bookingId)) {
          return res.status(400).json({ error: "Invalid booking id" });
        }
        const result = await bookingCollection.deleteOne({
          _id: new ObjectId(bookingId),
        });
        if (result.deletedCount === 0) {
          return res.status(404).json({ error: "Booking data not found" });
        }
        res.status(200).json({
          message: "Booking data deleted successfully",
        });
      } catch (err) {
        console.error("Error deleting Booking data:", err);
        res.status(500).json({ error: "Failed to delete Booking data" });
      }
    });

    // get all destinations
    app.get("/destination", async (req, res) => {
      try {
        const destinations = await destinationCollection.find({}).toArray();
        res.json(destinations);
      } catch (err) {
        console.error("Error fetching destinations:", err);
        res.status(500).json({ error: "Failed to fetch destinations" });
      }
    });

    // get single destination by id
    app.get("/destination/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const destination = await destinationCollection.findOne({
          _id: new ObjectId(id),
        });
        if (!destination) {
          return res.status(404).json({ error: "Destination not found" });
        }
        res.json(destination);
      } catch (err) {
        console.error("Error fetching destination:", err);
        res.status(500).json({ error: "Failed to fetch destination" });
      }
    });

    // add new destination
    app.post(
      "/destination",
      (req, res, next) => {
        const token = req.headers?.authorization; 

        console.log(token,"token received in server");
        next()
      },
      async (req, res) => {
        try {
          const destination = req.body;
          const result = await destinationCollection.insertOne(destination);
          res
            .status(201)
            .json({ message: "Destination added", id: result.insertedId });
        } catch (err) {
          console.error("Error adding destination:", err);
          res.status(500).json({ error: "Failed to add destination" });
        }
      },
    );

    // update existing destination
    app.patch("/destination/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const updateDestination = req.body;
        console.log(
          "Updating destination with ID:",
          id,
          "Data:",
          updateDestination,
        );
        const result = await destinationCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updateDestination },
        );
        if (result.matchedCount === 0) {
          return res.status(404).json({ error: "Destination not found" });
        }
        res.json({ message: "Destination updated" });
      } catch (error) {
        console.error("Error updating destination:", error);
        res.status(500).json({ error: "Failed to update destination" });
      }
    });

    app.delete("/destination/:id", async (req, res) => {
      try {
        const id = req.params.id;
        if (!ObjectId.isValid(id)) {
          return res.status(400).json({
            error: "Invalid destination id",
          });
        }
        const result = await destinationCollection.deleteOne({
          _id: new ObjectId(id),
        });
        if (result.deletedCount === 0) {
          return res.status(404).json({ error: "Destination not found" });
        }
        res.status(200).json({
          message: "destination deleted successfully",
        });
      } catch (error) {
        console.error("Error deleting destination:", error);
        res.status(500).json({ error: "Failed to delete destination" });
      }
    });

    await client.db("admin").command({ ping: 1 });
    // console.log("MongoDB connected!");

    app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err);
    process.exit(1);
  }
}

startServer();
