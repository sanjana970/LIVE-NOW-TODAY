import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import { Users, UserPlus, Search as SearchIcon, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

interface Profile {
  id: string
  username: string
  full_name: string
  avatar_url: string | null
}

interface Friendship {
  id: string
  requester_id: string
  receiver_id: string
  status: 'pending' | 'accepted' | 'rejected'
  created_at: string
  profiles: Profile
}

const Friends: React.FC = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Profile[]>([])
  const [friends, setFriends] = useState<Profile[]>([])
  const [pendingRequests, setPendingRequests] = useState<Friendship[]>([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'friends' | 'requests' | 'search'>('friends')

  const goToProfile = (id: string) => navigate(`/user/${id}`)

  const searchUsers = async () => {
    if (!searchQuery.trim() || !user) return
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', user.id)
        .or(`username.ilike.%${searchQuery}%,full_name.ilike.%${searchQuery}%`)
        .limit(10)

      if (error) throw error
      setSearchResults(data || [])
    } catch {
      toast.error('Failed to search users')
    } finally {
      setLoading(false)
    }
  }

  const fetchFriends = async () => {
    if (!user) return
    try {
      const { data, error } = await supabase
        .from('friendships')
        .select(`*, requester:requester_id (id, username, full_name, avatar_url), receiver:receiver_id (id, username, full_name, avatar_url)`)
        .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .eq('status', 'accepted')

      if (error) throw error

      const friendProfiles = (data || []).map((f: any) =>
        f.requester_id === user.id ? f.receiver : f.requester
      )

      setFriends(friendProfiles)
    } catch {
      toast.error('Failed to fetch friends')
    }
  }

  const fetchPendingRequests = async () => {
    if (!user) return
    try {
      const { data, error } = await supabase
        .from('friendships')
        .select(`*, profiles:requester_id (id, username, full_name, avatar_url)`)
        .eq('receiver_id', user.id)
        .eq('status', 'pending')

      if (error) throw error
      setPendingRequests(data || [])
    } catch {
      toast.error('Failed to fetch friend requests')
    }
  }

  const sendFriendRequest = async (receiverId: string) => {
    if (!user) return
    try {
      const { data: existing } = await supabase
        .from('friendships')
        .select('*')
        .or(`and(requester_id.eq.${user.id},receiver_id.eq.${receiverId}),and(requester_id.eq.${receiverId},receiver_id.eq.${user.id})`)
        .maybeSingle()

      if (existing) {
        toast.error('Friend request already exists')
        return
      }

      const { error } = await supabase
        .from('friendships')
        .insert([{ requester_id: user.id, receiver_id: receiverId, status: 'pending' }])

      if (error) throw error
      toast.success('Friend request sent!')
      setSearchResults(prev => prev.filter(p => p.id !== receiverId))
    } catch {
      toast.error('Failed to send request')
    }
  }

  const respondToFriendRequest = async (id: string, status: 'accepted' | 'rejected') => {
    try {
      const { error } = await supabase
        .from('friendships')
        .update({ status })
        .eq('id', id)

      if (error) throw error
      toast.success(`Request ${status}`)
      fetchPendingRequests()
      fetchFriends()
    } catch {
      toast.error('Failed to update request')
    }
  }

  useEffect(() => {
    fetchFriends()
    fetchPendingRequests()
  }, [user])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim()) searchUsers()
      else setSearchResults([])
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  const Avatar = ({ profile }: { profile: Profile }) => (
    profile.avatar_url ? (
      <img
        src={profile.avatar_url}
        alt={profile.full_name}
        className="w-10 h-10 rounded-full object-cover border border-gray-300"
      />
    ) : (
      <div className="w-10 h-10 bg-gradient-to-r from-pink-400 to-purple-500 rounded-full flex items-center justify-center">
        <User size={18} className="text-white" />
      </div>
    )
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 px-4 py-8">
      <h1 className="text-3xl font-bold text-center mb-6">Friends</h1>

      {/* Tabs */}
      <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg border border-white/20 p-2 mb-8">
        <div className="flex flex-wrap gap-2 w-full">
          {[
            { key: 'friends', label: `Friends (${friends.length})`, icon: <Users size={18} /> },
            { key: 'requests', label: `Requests (${pendingRequests.length})`, icon: <UserPlus size={18} /> },
            { key: 'search', label: 'Search', icon: <SearchIcon size={18} /> },
          ].map((tab: any) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 min-w-[30%] flex items-center justify-center gap-2 px-3 py-2 rounded-xl font-medium transition-all duration-200 ${
                activeTab === tab.key
                  ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.icon}
              <span className="text-sm">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Friends List */}
      {activeTab === 'friends' && (
        <div>
          {friends.length === 0 ? (
            <p className="text-center text-gray-500">You have no friends yet</p>
          ) : (
            friends.map(f => (
              <div key={f.id} className="flex items-center justify-between mb-3 bg-white rounded-xl p-4">
                <div onClick={() => goToProfile(f.id)} className="flex items-center space-x-4 cursor-pointer">
                  <Avatar profile={f} />
                  <div>
                    <h4 className="font-semibold">{f.full_name}</h4>
                    <p className="text-sm text-gray-500">@{f.username}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Friend Requests */}
      {activeTab === 'requests' && (
        <div>
          {pendingRequests.length === 0 ? (
            <p className="text-center text-gray-500">No friend requests</p>
          ) : (
            pendingRequests.map(req => (
              <div key={req.id} className="flex items-center justify-between mb-3 bg-white rounded-xl p-4">
                <div onClick={() => goToProfile(req.profiles.id)} className="flex items-center space-x-4 cursor-pointer">
                  <Avatar profile={req.profiles} />
                  <div>
                    <h4 className="font-semibold">{req.profiles.full_name}</h4>
                    <p className="text-sm text-gray-500">@{req.profiles.username}</p>
                  </div>
                </div>
                <div className="space-x-2">
                  <button
                    onClick={() => respondToFriendRequest(req.id, 'accepted')}
                    className="bg-green-500 text-white px-3 py-1 rounded-full text-sm"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => respondToFriendRequest(req.id, 'rejected')}
                    className="bg-red-500 text-white px-3 py-1 rounded-full text-sm"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Search Users */}
      {activeTab === 'search' && (
        <div>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full mb-4 px-4 py-2 border rounded-xl text-sm"
            placeholder="Search by username or full name..."
          />
          {loading ? (
            <p className="text-center text-gray-500">Searching...</p>
          ) : (
            searchResults.map(profile => (
              <div key={profile.id} className="flex items-center justify-between mb-3 bg-white rounded-xl p-4">
                <div onClick={() => goToProfile(profile.id)} className="flex items-center space-x-4 cursor-pointer">
                  <Avatar profile={profile} />
                  <div>
                    <h4 className="font-semibold">{profile.full_name}</h4>
                    <p className="text-sm text-gray-500">@{profile.username}</p>
                  </div>
                </div>
                <button
                  onClick={() => sendFriendRequest(profile.id)}
                  className="bg-gradient-to-r from-pink-500 to-purple-600 text-white px-4 py-2 rounded-full text-sm"
                >
                  Add
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export default Friends
