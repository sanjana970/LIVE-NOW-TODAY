import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

interface FriendProfile {
  id: string
  username: string
  full_name: string
  avatar_url: string | null
}

const ChatList: React.FC = () => {
  const { user } = useAuth()
  const [friends, setFriends] = useState<FriendProfile[]>([])
  const navigate = useNavigate()

  const fetchFriends = async () => {
    if (!user) return

    const { data, error } = await supabase
      .from('friendships')
      .select(
        `
        id,
        status,
        requester_id,
        receiver_id,
        requester:requester_id ( id, username, full_name, avatar_url ),
        receiver:receiver_id ( id, username, full_name, avatar_url )
      `
      )
      .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .eq('status', 'accepted')

    if (error) {
      console.error(error)
      return
    }

    const friendsList = data.map((entry: any) => {
      return entry.requester_id === user.id ? entry.receiver : entry.requester
    })

    setFriends(friendsList)
  }

  useEffect(() => {
    fetchFriends()
  }, [])

  const handleChatOpen = async (friendId: string) => {
    if (!user) return

    // Check if conversation already exists
    const { data: existing, error } = await supabase
      .from('conversations')
      .select('*')
      .or(`and(user1_id.eq.${user.id},user2_id.eq.${friendId}),and(user1_id.eq.${friendId},user2_id.eq.${user.id})`)
      .single()

    let conversationId = existing?.id

    // If not, create it
    if (!conversationId) {
      const { data: created, error: insertError } = await supabase
        .from('conversations')
        .insert([
          {
            user1_id: user.id,
            user2_id: friendId,
          },
        ])
        .select()
        .single()

      if (insertError) {
        console.error(insertError)
        return
      }

      conversationId = created.id
    }

    navigate(`/chat/${conversationId}`)
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Chats</h1>
      {friends.length === 0 ? (
        <p className="text-gray-500">No friends to chat with.</p>
      ) : (
        <div className="space-y-4">
          {friends.map((friend) => (
            <div
              key={friend.id}
              onClick={() => handleChatOpen(friend.id)}
              className="flex items-center p-3 bg-white rounded-xl shadow cursor-pointer hover:bg-gray-50"
            >
              <img
                src={friend.avatar_url || '/placeholder-avatar.png'}
                className="w-12 h-12 rounded-full object-cover mr-4"
                alt="Avatar"
              />
              <div className="flex-1">
                <p className="font-semibold">{friend.full_name}</p>
                <p className="text-sm text-gray-500">Tap to chat</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default ChatList

