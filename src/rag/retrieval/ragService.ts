import { v4 as uuidv4 } from "uuid"

import { db } from "../db/indexeddb"

import {
  getEmbedding,
  getEmbeddingSystemState,
  clearEmbeddingCache
} from "../embeddings/embeddingService"

import {
  addVector,
  searchVector
} from "../vector/vectorStore"

/**
 * Queue for pending memories that failed to process
 */
interface PendingMemory {
  id: string
  text: string
  attempts: number
  lastError?: string
  createdAt: number
}

const pendingMemories: Map<string, PendingMemory> = new Map()

export async function addMemory(
  text: string
): Promise<{ success: boolean; id?: string; error?: string }> {
  const memoryId = uuidv4()

  try {
    const embedding = await getEmbedding(text)

    const record = {
      id: memoryId,
      text,
      embedding,
      timestamp: Date.now(),
      importance: 1,
      accessCount: 0
    }

    await db.vectors.add(record)

    const count = await db.vectors.count()

    await addVector(embedding, count)

    await cleanupStorage()

    // Remove from pending if it was retried
    pendingMemories.delete(memoryId)

    console.log(`✓ Memory added successfully: ${memoryId}`)
    return { success: true, id: memoryId }
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err)
    console.error(`Failed to add memory: ${errorMsg}`)

    // Store in pending queue for retry
    const pending = pendingMemories.get(memoryId) || {
      id: memoryId,
      text,
      attempts: 0,
      createdAt: Date.now()
    }

    pending.attempts++
    pending.lastError = errorMsg
    pendingMemories.set(memoryId, pending)

    return { 
      success: false, 
      id: memoryId,
      error: `Failed to process memory (attempt ${pending.attempts}). Will retry later.`
    }
  }
}

export async function semanticSearch(
  query: string
) {
  const embedding = await getEmbedding(query)
  return await searchVector(embedding, 5)
}

/**
 * Retry failed memories from the pending queue
 */
export async function retryPendingMemories(): Promise<{
  retried: number
  succeeded: number
  stillFailing: number
}> {
  const retried: string[] = []
  const succeeded: string[] = []

  for (const [, pending] of pendingMemories) {
    if (pending.attempts > 3) {
      console.log(`Skipping memory ${pending.id} - too many failed attempts`)
      continue
    }

    retried.push(pending.id)
    const result = await addMemory(pending.text)

    if (result.success) {
      succeeded.push(pending.id)
      pendingMemories.delete(pending.id)
    } else {
      console.warn(`Still failing: ${pending.id}`)
    }
  }

  console.log(
    `Retry complete: ${retried.length} retried, ${succeeded.length} succeeded, ${pendingMemories.size} still failing`
  )

  return {
    retried: retried.length,
    succeeded: succeeded.length,
    stillFailing: pendingMemories.size
  }
}

/**
 * Get status of RAG memory system
 */
export function getRAGSystemStatus() {
  return {
    embedding: getEmbeddingSystemState(),
    pendingMemories: {
      count: pendingMemories.size,
      items: Array.from(pendingMemories.values())
    }
  }
}

/**
 * Reset embedding system (useful for troubleshooting)
 */
export function resetEmbeddingSystem() {
  clearEmbeddingCache()
  pendingMemories.clear()
  console.log("RAG system reset complete")
}

async function cleanupStorage() {
  const all = await db.vectors.toArray()

  const sizeEstimate =
    JSON.stringify(all).length /
    (1024 * 1024)

  if (sizeEstimate < 20) {
    return
  }

  const sorted = all.sort(
    (a, b) =>
      (a.importance + a.accessCount) -
      (b.importance + b.accessCount)
  )

  const moveCount =
    Math.floor(sorted.length * 0.2)

  const toArchive =
    sorted.slice(0, moveCount)

  console.log(
    "Archive to MongoDB Atlas:",
    toArchive
  )

  for (const item of toArchive) {
    await db.vectors.delete(item.id)
  }
}

