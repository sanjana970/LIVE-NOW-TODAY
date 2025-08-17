import React, { useState, useEffect } from 'react'
import { EyeOff } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import PostCard from '../components/Feed/PostCard'
import CameraCapture from '../components/Camera/CameraCapture'
import toast from 'react-hot-toast'

interface Profile {
  id: string
  username: string
  full_name: string
  avatar_url: string | null
}

interface Post {
  id: string
  user_id: string
  image_url: string
  caption: string | null
  created_at: string
  profiles: Profile
}

const Home: React.FC = () => {
  const { user } = useAuth()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [showCamera, setShowCamera] = useState(false)

  const fetchFriendIds = async (): Promise<string[]> => {
    if (!user?.id) return []

    const { data, error } = await supabase
      .from('friendships')
      .select('requester_id, receiver_id')
      .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .eq('status', 'accepted')

    if (error) {
      console.error('Error fetching friendships:', error)
      toast.error('Failed to fetch friends')
      return []
    }

    const friendIds = data.map((row) =>
      row.requester_id === user.id ? row.receiver_id : row.requester_id
    )

    return [user.id, ...friendIds]
  }

  const fetchFeed = async () => {
    setLoading(true)

    const friendIds = await fetchFriendIds()
    if (friendIds.length === 0) {
      setPosts([])
      setLoading(false)
      return
    }

    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

    const { data, error } = await supabase
      .from('posts')
      .select(`
        *,
        profiles (
          id,
          username,
          full_name,
          avatar_url
        )
      `)
      .in('user_id', friendIds)
      .gte('created_at', cutoff)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching posts:', error)
      toast.error('Failed to load posts')
    } else {
      setPosts(data || [])
    }

    setLoading(false)
  }

  const handleCapture = () => {
    setShowCamera(false)
    setTimeout(() => fetchFeed(), 1000)
  }

  useEffect(() => {
    fetchFeed()
  }, [])

  if (showCamera) {
    return (
      <div className="fixed inset-0 z-50 bg-black">
        <CameraCapture onCapture={handleCapture} onClose={() => setShowCamera(false)} />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 text-gray-800 relative pb-32">
      {/* Top Bar */}
      <div className="sticky top-0 z-10 bg-white/70 backdrop-blur-lg border-b border-white/20 px-6 py-4 shadow-sm flex items-center justify-between">
        <a href="/">
          <img src="/logolnt.png" alt="LNT Logo" className="h-10" />
        </a>
        <button
          onClick={() => setShowCamera(true)}
          className="bg-gradient-to-r from-pink-500 to-purple-600 text-white px-4 py-2 rounded-full font-medium hover:from-pink-600 hover:to-purple-700 transition"
        >
          Take a Moment
        </button>
      </div>

      {/* Feed */}
      <div className="max-w-xl mx-auto px-4">
        {loading ? (
          <p className="text-center text-gray-500 mt-24">Loading your feed...</p>
        ) : posts.length === 0 ? (
          <div className="text-center mt-20">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-white/70 flex items-center justify-center shadow">
              <EyeOff size={40} className="text-purple-500" />
            </div>
            <h2 className="text-xl font-bold mb-2">No posts yet</h2>
            <p className="text-gray-600 mb-6">
              Only posts from the last 24 hours are visible.
            </p>
            <button
              onClick={() => setShowCamera(true)}
              className="bg-white px-6 py-3 rounded-full font-semibold shadow-md hover:scale-105 transition"
            >
              Share your Moment
            </button>
          </div>
        ) : (
          <div className="space-y-6 mt-6">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Home
