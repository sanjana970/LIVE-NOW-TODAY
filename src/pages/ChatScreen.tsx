import React, { useEffect, useState, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  created_at: string
}

const ChatScreen: React.FC = () => {
  const { id: conversationId } = useParams()
  const { user } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [friendName, setFriendName] = useState('')
  const [friendId, setFriendId] = useState('')
  const [friendAvatar, setFriendAvatar] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  const fetchMessages = async () => {
    if (!conversationId) return

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })

    if (error) {
      toast.error('Failed to load messages')
      console.error(error)
    } else {
      setMessages(data || [])
    }
  }

  const getFriendInfo = async () => {
    if (!conversationId || !user?.id) return

    const { data, error } = await supabase
      .from('conversations')
      .select('user1_id, user2_id')
      .eq('id', conversationId)
      .single()

    if (error || !data) return

    const friend = data.user1_id === user.id ? data.user2_id : data.user1_id
    setFriendId(friend)

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, avatar_url')
      .eq('id', friend)
      .single()

    setFriendName(profile?.full_name || 'Friend')
    setFriendAvatar(profile?.avatar_url || null)
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || !conversationId || !user?.id || !friendId) return

    const message = {
      conversation_id: conversationId,
      sender_id: user.id,
      receiver_id: friendId,
      content: newMessage.trim(),
    }

    const { error } = await supabase.from('messages').insert(message)

    if (error) {
      console.error(error)
      toast.error('Failed to send message')
    } else {
      setMessages((prev) => [...prev, { ...message, id: crypto.randomUUID(), created_at: new Date().toISOString() }])
      setNewMessage('')
    }
  }

  useEffect(() => {
    if (!conversationId) return

    const subscription = supabase
      .channel('messages-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          const newMsg = payload.new as Message
          if (newMsg.conversation_id === conversationId) {
            setMessages((prev) => [...prev, newMsg])
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(subscription)
    }
  }, [conversationId])

  useEffect(() => {
    fetchMessages()
    getFriendInfo()
  }, [conversationId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50">
      <header className="bg-white/70 border-b border-white/30 px-4 py-3 shadow-sm">
        <h2 className="text-xl font-semibold">{friendName}</h2>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-3">
        {messages.map((msg) => {
          const isMe = msg.sender_id === user?.id
          return (
            <div
              key={msg.id}
              className={`flex w-full ${
                isMe ? 'justify-end' : 'justify-start'
              }`}
            >
              {!isMe && friendAvatar && (
                <img
                  src={friendAvatar}
                  alt="avatar"
                  className="w-8 h-8 rounded-full border shadow mr-2 self-end"
                />
              )}
              <div
                className={`max-w-xs px-4 py-2 rounded-2xl text-sm shadow ${
                  isMe
                    ? 'bg-purple-500 text-white rounded-br-none'
                    : 'bg-white text-gray-800 rounded-bl-none'
                }`}
              >
                {msg.content}
              </div>
            </div>
          )
        })}
        <div ref={messagesEndRef} />
      </div>

      <div className="px-4 py-3 bg-white border-t border-white/30">
        <div className="flex gap-2">
          <input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 rounded-full bg-gray-100 focus:outline-none"
          />
          <button
            onClick={sendMessage}
            className="bg-gradient-to-r from-pink-500 to-purple-500 text-white px-4 py-2 rounded-full"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  )
}

export default ChatScreen
