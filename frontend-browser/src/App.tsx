import { useState, useEffect } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import GlobeLoader from './components/GlobeLoader'

function App() {
  const [count, setCount] = useState(0)
  const [backendMessage, setBackendMessage] = useState<string>('Loading from backend...')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const startTime = Date.now();
    // Fetch data from our Rust backend
    fetch('http://localhost:3000/api/departments')
      .then(response => {
        if (!response.ok) {
          throw new Error('Network response was not ok')
        }
        return response.text()
      })
      .then(data => {
        setBackendMessage(data);
        const elapsed = Date.now() - startTime;
        const delay = Math.max(0, 2000 - elapsed);
        setTimeout(() => setIsLoading(false), delay);
      })
      .catch(error => {
        console.error('Error fetching data:', error);
        setBackendMessage('Failed to connect to backend ❌');
        const elapsed = Date.now() - startTime;
        const delay = Math.max(0, 2000 - elapsed);
        setTimeout(() => setIsLoading(false), delay);
      })
  }, [])

  if (isLoading) {
    return (
      <div style={{ 
        height: '100vh', 
        width: '100vw', 
        display: 'flex', 
        flexDirection: 'column',
        justifyContent: 'center', 
        alignItems: 'center', 
        background: '#f4f1ec',
        gap: '20px'
      }}>
        <GlobeLoader />
        <div style={{ 
          fontFamily: 'system-ui, sans-serif', 
          color: '#1c1a18', 
          fontWeight: 500,
          letterSpacing: '2px',
          fontSize: '14px'
        }}>HIFY</div>
      </div>
    );
  }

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
