import { loadHnswlib } from "hnswlib-wasm"

const DIMENSIONS = 384
const MAX_ELEMENTS = 10000

let index: any = null

export async function initVectorStore() {

  if (index) return index

  const lib = await loadHnswlib()

  index = new lib.HierarchicalNSW(
    "cosine",
    DIMENSIONS,
    "index.hnsw"
  )

  index.initIndex(MAX_ELEMENTS, 16, 200, 100)

  return index
}

export async function addVector(
  embedding: number[],
  id: number
) {
  await initVectorStore()

  index.addPoint(embedding, id, false)
}

export async function searchVector(
  embedding: number[],
  k = 5
) {
  await initVectorStore()

  return index.searchKnn(embedding, k, undefined)
}

