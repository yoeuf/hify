import { useState, useEffect } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'

function App() {
  const [count, setCount] = useState(0)
  const [backendMessage, setBackendMessage] = useState<string>('Loading from backend...')

  useEffect(() => {
    // Fetch data from our Rust backend
    fetch('http://localhost:3000/api/departments')
      .then(response => {
        if (!response.ok) {
          throw new Error('Network response was not ok')
        }
        return response.text() // Our backend currently returns plain text
      })
      .then(data => setBackendMessage(data))
      .catch(error => {
        console.error('Error fetching data:', error)
        setBackendMessage('Failed to connect to backend ❌')
      })
  }, [])

  return (
    <>
      <div>
        <a href="https://vite.dev" target="_blank">
          <img src={viteLogo} className="logo" alt="Vite logo" />
        </a>
        <a href="https://react.dev" target="_blank">
          <img src={reactLogo} className="logo react" alt="React logo" />
        </a>
      </div>
      <h1>Hify</h1>
      <div className="card">
        <button onClick={() => setCount((count) => count + 1)}>
          count is {count}
        </button>
        <p>
          Backend connection status: <strong>{backendMessage}</strong>
        </p>
      </div>
      <p className="read-the-docs">
        If you see "list departments" above, the frontend is successfully talking to the Rust backend! 🎉
      </p>
    </>
  )
}

export default App
