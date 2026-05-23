import express from "express"
import cors from "cors"
import { MongoClient } from "mongodb"

const app = express()

app.use(cors())
app.use(express.json())

const uri = process.env.MONGODB_URI || "mongodb+srv://raxonlab_db_user:qlZws3gDdzpdWYJA@cluster0.og9w9c3.mongodb.net/?appName=Cluster0"
const dbName = process.env.MONGODB_DB || "rag_system"

if (!uri.startsWith("mongodb://") && !uri.startsWith("mongodb+srv://")) {
  throw new Error(
    'Invalid MongoDB URI. Set MONGODB_URI to a valid connection string starting with "mongodb://" or "mongodb+srv://".'
  )
}

const client = new MongoClient(uri)

await client.connect()

const db = client.db(dbName)

const collection =
  db.collection("memory")

app.post("/archive", async (req, res) => {

  try {

    const { records } = req.body

    if (records?.length) {
      await collection.insertMany(records)
    }

    res.json({
      success: true
    })

  } catch (err) {

    console.error(err)

    res.status(500).json({
      error: "archive failed"
    })
  }
})

app.listen(3001, () => {
  console.log("Backend running on 3001")
})
