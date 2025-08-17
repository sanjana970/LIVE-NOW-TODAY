import React, { useEffect, useState } from 'react'
import { User, Camera, Edit3, Calendar } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

interface Post {
  id: string
  image_url: string
  caption: string | null
  created_at: string
}

const Profile: React.FC = () => {
  const { user, profile, updateProfile } = useAuth()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [editBio, setEditBio] = useState(false)
  const [bioInput, setBioInput] = useState('')

  const fetchUserPosts = async () => {
    if (!user) return
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('id, image_url, caption, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setPosts(data || [])
    } catch (error) {
      console.error('Error fetching posts:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateBio = async () => {
    try {
      await updateProfile({ bio: bioInput })
      toast.success('Bio updated')
      setEditBio(false)
    } catch (error) {
      toast.error('Failed to update bio')
    }
  }

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !user) return

    try {
      const ext = file.name.split('.').pop()
      const fileName = `${user.id}_avatar.${ext}`
      const filePath = fileName

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath)
      const publicUrl = data?.publicUrl

      if (publicUrl) {
        await updateProfile({ avatar_url: publicUrl })
        toast.success('Avatar updated!')
      }
    } catch (error) {
      toast.error('Failed to upload avatar')
    }
  }

  const handleLogout = async () => {
    const confirmed = window.confirm('Are you sure you want to log out?')
    if (!confirmed) return

    try {
      const { data: session } = await supabase.auth.getSession()
      if (!session.session) {
        toast('Already logged out')
        window.location.href = '/auth'
        return
      }

      const { error } = await supabase.auth.signOut()
      if (error) throw error

      toast.success('Logged out')
      window.location.href = '/auth'
    } catch (err: any) {
      console.error('Logout error:', err.message)
      toast.error('Logout failed: ' + err.message)
    }
  }

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm('⚠️ Are you sure you want to permanently delete your account? This cannot be undone.')
    if (!confirmed || !user) return

    try {
      const { error: deleteError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', user.id)

      if (deleteError) throw deleteError

      await supabase.auth.signOut()
      toast.success('Account deleted')
      window.location.href = '/auth'
    } catch (error) {
      toast.error('Failed to delete account')
    }
  }

  useEffect(() => {
    fetchUserPosts()
  }, [user])

  useEffect(() => {
    if (profile?.bio) setBioInput(profile.bio)
  }, [profile])

  if (!profile || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50">
        <div className="text-center text-gray-600">Loading profile...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Profile Header */}
        <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg border border-white/20 p-8 mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            <div className="relative">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt="Avatar"
                  className="w-32 h-32 rounded-2xl object-cover border-4 border-purple-200"
                />
              ) : (
                <div className="w-32 h-32 bg-gradient-to-r from-pink-400 to-purple-500 rounded-2xl flex items-center justify-center">
                  <User size={48} className="text-white" />
                </div>
              )}
              <label className="absolute -bottom-2 -right-2 bg-white rounded-full p-2 shadow-lg cursor-pointer">
                <Camera size={20} className="text-gray-600" />
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </label>
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h1 className="text-3xl font-bold text-gray-800">{profile.full_name}</h1>
                  <p className="text-gray-600">@{profile.username}</p>
                </div>
                <button
                  onClick={() => setEditBio(!editBio)}
                  className="p-2 text-gray-500 hover:text-purple-600 hover:bg-purple-50 rounded-full"
                >
                  <Edit3 size={20} />
                </button>
              </div>

              {editBio ? (
                <div className="space-y-3">
                  <textarea
                    value={bioInput}
                    onChange={(e) => setBioInput(e.target.value)}
                    rows={3}
                    className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 resize-none"
                    placeholder="Update your bio"
                  />
                  <div className="flex space-x-3">
                    <button onClick={handleUpdateBio} className="bg-gradient-to-r from-pink-500 to-purple-600 text-white px-6 py-2 rounded-xl">
                      Save
                    </button>
                    <button onClick={() => setEditBio(false)} className="bg-gray-100 text-gray-700 px-6 py-2 rounded-xl">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                profile.bio && <p className="text-gray-700 mt-3">{profile.bio}</p>
              )}

              <div className="flex items-center space-x-4 text-sm text-gray-500 mt-4">
                <Calendar size={16} />
                <span>
                  Joined {profile.created_at ? formatDistanceToNow(new Date(profile.created_at), { addSuffix: true }) : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Posts Section */}
        <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg border border-white/20 p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Your Posts</h2>
          {posts.length === 0 ? (
            <div className="text-center py-16">
              <Camera size={48} className="text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 mb-2">No posts yet</h3>
              <p className="text-gray-500">Start sharing your moments!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="group relative bg-gray-100 rounded-xl overflow-hidden hover:shadow-lg transform hover:scale-105 transition duration-300"
                >
                  <img
                    src={post.image_url}
                    alt="Post"
                    className="w-full h-64 object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="absolute bottom-4 left-4 right-4 text-white">
                      {post.caption && (
                        <p className="text-sm mb-2 line-clamp-2">{post.caption}</p>
                      )}
                      <p className="text-xs opacity-80">
                        {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="bg-white/80 backdrop-blur-lg border border-white/20 shadow-lg p-6 rounded-2xl mt-12 max-w-md mx-auto text-center space-y-4">
          <h3 className="text-lg font-semibold text-gray-800">Account Actions</h3>
          <button
            onClick={handleLogout}
            className="w-full py-3 px-6 bg-gray-800 text-white rounded-xl hover:bg-gray-700"
          >
            Logout
          </button>
          <button
            onClick={handleDeleteAccount}
            className="w-full py-3 px-6 bg-red-500 text-white rounded-xl hover:bg-red-600"
          >
            Delete Account
          </button>
        </div>
      </div>
    </div>
  )
}

export default Profile
