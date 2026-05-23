import { useState } from "react"

import {
  addMemory,
  semanticSearch
} from "./rag/retrieval/ragService"

function App() {

  const [text, setText] =
    useState("")

  const [results, setResults] =
    useState<any>(null)

  async function handleAdd() {

    await addMemory(text)

    alert("Stored in memory")

    setText("")
  }

  async function handleSearch() {

    const res =
      await semanticSearch(text)

    setResults(res)
  }

  return (
    <div style={{
      padding: 40,
      fontFamily: "sans-serif"
    }}>
      <h1>Browser RAG</h1>

      <textarea
        value={text}
        onChange={(e) =>
          setText(e.target.value)
        }
        rows={5}
        cols={60}
      />

      <br /><br />

      <button onClick={handleAdd}>
        Add Memory
      </button>

      <button
        onClick={handleSearch}
        style={{ marginLeft: 10 }}
      >
        Search
      </button>

      <pre>
        {JSON.stringify(
          results,
          null,
          2
        )}
      </pre>
    </div>
  )
}

export default App

