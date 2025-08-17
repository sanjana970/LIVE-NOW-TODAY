import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Camera,
  User,
  Home,
  Users,
  MessageSquare
} from 'lucide-react'

const FloatingNavbar: React.FC = () => {
  const location = useLocation()

  // Hide navbar on capture screen
  if (location.pathname === '/capture') return null

  const navItems = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/friends', icon: Users, label: 'Friends' },
    { path: '/capture', icon: Camera, label: 'Capture', isSpecial: true },
    { path: '/chat', icon: MessageSquare, label: 'Chat' },
    { path: '/profile', icon: User, label: 'Profile' }
  ]

  return (
    <div className="fixed bottom-0 inset-x-0 z-50">
      <div className="bg-white/90 backdrop-blur-xl rounded-t-3xl shadow-2xl border-t border-white/20 px-6 py-3 w-full">
        <div className="flex items-center justify-between max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path

            if (item.isSpecial) {
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className="relative group"
                >
                  <div className="w-14 h-14 bg-gradient-to-r from-pink-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg transform transition-all duration-200 group-hover:scale-110 group-active:scale-95">
                    <Icon size={24} className="text-white" />
                  </div>
                  <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 bg-black/80 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                    {item.label}
                  </div>
                </Link>
              )
            }

            return (
              <Link
                key={item.path}
                to={item.path}
                className="relative group"
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 transform group-hover:scale-110 group-active:scale-95 ${
                    isActive
                      ? 'bg-gradient-to-r from-pink-100 to-purple-100 text-purple-600'
                      : 'text-gray-500 hover:bg-gray-100'
                  }`}
                >
                  <Icon size={20} />
                </div>
                <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 bg-black/80 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                  {item.label}
                </div>
                {isActive && (
                  <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-gradient-to-r from-pink-500 to-purple-600 rounded-full"></div>
                )}
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default FloatingNavbar
