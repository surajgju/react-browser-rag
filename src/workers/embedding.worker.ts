self.onmessage = async (event) => {

  const text = event.data

  postMessage({
    status: "processing",
    text
  })
}

