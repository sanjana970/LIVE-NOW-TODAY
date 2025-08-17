import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Loader2, ArrowLeft } from 'lucide-react'

const UserProfile: React.FC = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single()

      if (!error) setProfile(data)
      setLoading(false)
    }

    if (id) fetchProfile()
  }, [id])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="animate-spin" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Profile not found.
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 px-6 py-8">
      {/* Top Bar */}
      <div className="mb-6 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="bg-white/80 hover:bg-white text-gray-800 rounded-full p-2 shadow"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-bold">User Profile</h1>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
        <img
          src={profile.avatar_url || '/default-avatar.png'}
          alt="avatar"
          className="w-24 h-24 rounded-full mx-auto mb-4 object-cover"
        />
        <h1 className="text-2xl font-bold">{profile.full_name}</h1>
        <p className="text-gray-500">@{profile.username}</p>
        {profile.bio && <p className="mt-4 text-sm text-gray-600">{profile.bio}</p>}
      </div>
    </div>
  )
}

export default UserProfile
