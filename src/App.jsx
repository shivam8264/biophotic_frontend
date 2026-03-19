import { Route, Router, Routes } from 'react-router-dom'
import './App.css'
import HomePage from './components/HomePage/HomePage'
import Solutions from './components/Solutions/Solutions'

function App() {

  return (
      <div className="App">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/solutions" element={<Solutions />} />
        </Routes>
      </div>
  )
}

export default App
