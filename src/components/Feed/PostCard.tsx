import React, { useState, useEffect } from 'react'
import {
  Heart,
  MessageCircle,
  Share,
  MoreHorizontal,
  User,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import toast from 'react-hot-toast'

interface Profile {
  id: string
  username: string
  full_name: string
  avatar_url: string | null
}

interface Comment {
  id: string
  text: string
  created_at: string
  user_id: string
  profiles: Profile | null
}

interface Post {
  id: string
  user_id: string
  image_url: string
  caption: string | null
  created_at: string
  profiles: Profile | null
}

interface PostCardProps {
  post: Post
}

const PostCard: React.FC<PostCardProps> = ({ post }) => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [showComments, setShowComments] = useState(false)
  const [loading, setLoading] = useState(false)
  const [liked, setLiked] = useState(false)

  const fetchComments = async () => {
    const { data, error } = await supabase
      .from('comments')
      .select('*, profiles (id, username, full_name, avatar_url)')
      .eq('post_id', post.id)
      .order('created_at', { ascending: true })

    if (!error) setComments(data || [])
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim() || !user) return

    setLoading(true)
    const { error } = await supabase.from('comments').insert([
      {
        post_id: post.id,
        user_id: user.id,
        text: newComment.trim(),
      },
    ])

    if (!error) {
      setNewComment('')
      fetchComments()
      toast.success('Comment added! 💬')
    } else {
      toast.error('Failed to add comment')
    }
    setLoading(false)
  }

  const fetchLikedStatus = async () => {
    if (!user) return
    const { data } = await supabase
      .from('likes')
      .select('id')
      .eq('post_id', post.id)
      .eq('user_id', user.id)
      .single()

    setLiked(!!data)
  }

  const toggleLike = async () => {
    if (!user) return
    if (liked) {
      await supabase
        .from('likes')
        .delete()
        .eq('post_id', post.id)
        .eq('user_id', user.id)
      setLiked(false)
    } else {
      await supabase.from('likes').insert([
        { post_id: post.id, user_id: user.id },
      ])
      setLiked(true)
    }
  }

  useEffect(() => {
    fetchLikedStatus()
  }, [user, post.id])

  useEffect(() => {
    if (showComments) fetchComments()
  }, [showComments])

  const goToUserProfile = (id: string) => {
    if (id) navigate(`/user/${id}`)
  }

  return (
    <div className="bg-white rounded-3xl shadow-lg overflow-hidden mb-6 border border-gray-100">
      {/* Header */}
      <div className="p-4 pb-3">
        <div className="flex items-center justify-between">
          <div
            className="flex items-center space-x-3 cursor-pointer"
            onClick={() => goToUserProfile(post.profiles?.id || '')}
          >
            {post.profiles?.avatar_url ? (
              <img
                src={post.profiles.avatar_url}
                alt={post.profiles.full_name}
                className="w-12 h-12 rounded-full object-cover border-2 border-pink-200"
              />
            ) : (
              <div className="w-12 h-12 bg-gradient-to-r from-pink-400 to-purple-500 rounded-full flex items-center justify-center">
                <User size={20} className="text-white" />
              </div>
            )}
            <div>
              <h3 className="font-bold text-gray-900">
                {post.profiles?.full_name ?? 'Unknown User'}
              </h3>
              <p className="text-sm text-gray-500">
                @{post.profiles?.username ?? 'unknown'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-500 font-medium">
              {formatDistanceToNow(new Date(post.created_at), {
                addSuffix: true,
              })}
            </span>
            <button className="p-2 hover:bg-gray-100 rounded-full transition-colors duration-200">
              <MoreHorizontal size={20} className="text-gray-500" />
            </button>
          </div>
        </div>
      </div>

      {/* Image */}
      <div className="relative">
        <img
          src={post.image_url}
          alt="Post"
          className="w-full aspect-square object-cover"
          onError={(e) => {
            e.currentTarget.src =
              'https://placehold.co/400x400?text=Image+Not+Found'
          }}
        />
      </div>

      {/* Caption */}
      <div className="p-4">
        {post.caption && (
          <p className="text-gray-900 mb-4 leading-relaxed font-medium">
            {post.caption}
          </p>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-6">
            <button
              onClick={toggleLike}
              className={`flex items-center space-x-2 transition-all duration-200 group ${
                liked ? 'text-red-500' : 'text-gray-600 hover:text-red-500'
              }`}
            >
              <Heart
                size={24}
                className={`group-hover:scale-110 transition-transform duration-200 ${
                  liked ? 'fill-current' : ''
                }`}
              />
              <span className="text-sm font-medium">Like</span>
            </button>

            <button
              onClick={() => setShowComments(!showComments)}
              className="flex items-center space-x-2 text-gray-600 hover:text-blue-500 transition-colors duration-200 group"
            >
              <MessageCircle
                size={24}
                className="group-hover:scale-110 transition-transform duration-200"
              />
              <span className="text-sm font-medium">{comments.length} Comments</span>
            </button>

            <button className="flex items-center space-x-2 text-gray-600 hover:text-green-500 transition-colors duration-200 group">
              <Share
                size={24}
                className="group-hover:scale-110 transition-transform duration-200"
              />
              <span className="text-sm font-medium">Share</span>
            </button>
          </div>
        </div>

        {/* Comments */}
        {showComments && (
          <div className="border-t border-gray-100 pt-4 space-y-4">
            <form onSubmit={handleAddComment} className="flex space-x-3">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-full focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <button
                type="submit"
                disabled={loading || !newComment.trim()}
                className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full font-medium disabled:opacity-50"
              >
                {loading ? 'Posting...' : 'Post'}
              </button>
            </form>

            <div className="space-y-3 max-h-64 overflow-y-auto">
              {comments.map((comment) => (
                <div key={comment.id} className="flex space-x-3">
                  {comment.profiles?.avatar_url ? (
                    <img
                      src={comment.profiles.avatar_url}
                      alt={comment.profiles.full_name}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 bg-gradient-to-r from-pink-400 to-purple-500 rounded-full flex items-center justify-center">
                      <User size={14} className="text-white" />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="bg-gray-50 rounded-2xl px-4 py-3">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-sm font-bold text-gray-900">
                          {comment.profiles?.full_name ?? 'Anonymous'}
                        </span>
                        <span className="text-xs text-gray-500">
                          @{comment.profiles?.username ?? 'unknown'}
                        </span>
                      </div>
                      <p className="text-gray-800">{comment.text}</p>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 ml-4">
                      {formatDistanceToNow(new Date(comment.created_at), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default PostCard
