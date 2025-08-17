import React from 'react'
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'
import { Toaster } from 'react-hot-toast'

import { AuthProvider, useAuth } from './contexts/AuthContext'

// Pages
import Home from './pages/Home'
import Profile from './pages/Profile'
import Friends from './pages/Friends'
import Capture from './pages/Capture'
import Chat from './pages/ChatList'
import ChatScreen from './pages/ChatScreen'
import UserProfile from './pages/UserProfile'
import AuthForm from './components/Auth/AuthForm'

// UI
import FloatingNavbar from './components/Layout/FloatingNavbar'

const LoadingScreen = () => (
  <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 flex flex-col items-center justify-center">
    <div className="w-20 h-20 bg-gradient-to-r from-pink-400 to-purple-500 rounded-3xl flex items-center justify-center animate-pulse shadow-lg mb-4">
      <span className="text-white font-bold text-3xl">LNT</span>
    </div>
    <p className="text-gray-600 text-lg">Loading...</p>
  </div>
)

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth()

  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/auth" replace />
  return <>{children}</>
}

const AppContent: React.FC = () => {
  const { user } = useAuth()

  return (
    <Router>
      <div className="min-h-screen pb-28 bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50">
        <Routes>
          <Route path="/auth" element={user ? <Navigate to="/" replace /> : <AuthForm />} />

          {/* Protected Pages */}
          <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
          <Route path="/friends" element={<ProtectedRoute><Friends /></ProtectedRoute>} />
          <Route path="/capture" element={<ProtectedRoute><Capture /></ProtectedRoute>} />
          <Route path="/chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
          <Route path="/chat/:id" element={<ProtectedRoute><ChatScreen /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/user/:id" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {user && <FloatingNavbar />}
      </div>

      <Toaster
        position="top-center"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '16px',
            fontSize: '14px',
            fontWeight: '500',
          },
        }}
      />
    </Router>
  )
}

const App: React.FC = () => (
  <AuthProvider>
    <AppContent />
  </AuthProvider>
)

export default App
