import { loadHnswlib } from "hnswlib-wasm"
import { promises as fs } from "fs"
import path from "path"

const DIMENSIONS = 384
const MAX_ELEMENTS = 10000
const INDEX_FILE = path.resolve(__dirname, "index.hnsw")

let index: any = null

/**
 * Initialize the vector store. If a persisted index file exists, it will be loaded.
 * Otherwise a new index is created and initialized.
 */
export async function initVectorStore() {
  if (index) return index

  const lib = await loadHnswlib()

  index = new lib.HierarchicalNSW(
    "cosine",
    DIMENSIONS,
    "index.hnsw"
  )

  // If a persisted index exists, load it instead of re‑initializing
  try {
    await fs.access(INDEX_FILE)
    // Load existing index from file
    await index.loadIndex(INDEX_FILE)
    console.log("✅ Loaded existing HNSW index from", INDEX_FILE)
  } catch (_) {
    // No existing index, initialize a new one
    index.initIndex(MAX_ELEMENTS, 16, 200, 100)
    console.log("🔧 Initialized new HNSW index")
  }

  return index
}

/** Add a vector to the store and persist the index to disk */
export async function addVector(
  embedding: number[],
  id: number
) {
  await initVectorStore()

  index.addPoint(embedding, id, false)
  // Persist the index after mutation
  try {
    await index.saveIndex(INDEX_FILE)
    console.log("💾 Saved HNSW index to", INDEX_FILE)
  } catch (e) {
    console.warn("⚠️ Failed to save HNSW index:", e)
  }
}

/** Search the vector store */
export async function searchVector(
  embedding: number[],
  k = 5
) {
  await initVectorStore()

  return index.searchKnn(embedding, k, undefined)
}

/** Utility to inspect the current in‑memory index state */
export async function inspectVectorStore() {
  await initVectorStore()
  const count = index.getCurrentCount ? index.getCurrentCount() : undefined
  const size = index.getSize ? index.getSize() : undefined
  console.log("🧭 Vector store inspection:")
  console.log("   Elements stored:", count)
  console.log("   Index size (bytes):", size)
  console.log("   Index file path:", INDEX_FILE)
  return { count, size, indexFile: INDEX_FILE }
}
