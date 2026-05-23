import Dexie, { Table } from "dexie"
import { VectorRecord } from "../../types/vector"

class RagDatabase extends Dexie {
  vectors!: Table<VectorRecord>

  constructor() {
    super("rag_database")

    this.version(1).stores({
      vectors: "id,timestamp,importance,accessCount"
    })
  }
}

export const db = new RagDatabase()

