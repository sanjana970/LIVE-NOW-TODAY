import React from 'react'
import { formatDistanceToNow } from 'date-fns'

interface PostCardProps {
  post: {
    id: string
    image_url: string
    caption?: string
    created_at: string
    user: {
      username: string
      avatar_url?: string
    }
  }
}

const PostCard: React.FC<{ post: PostCardProps['post'] }> = ({ post }) => {
  return (
    <div className="bg-zinc-900 rounded-2xl p-4 mb-4 shadow-md">
      <div className="flex items-center mb-3">
        <img
          src={post.user.avatar_url || '/default-avatar.png'}
          alt="avatar"
          className="w-10 h-10 rounded-full object-cover mr-3"
        />
        <div>
          <p className="font-semibold text-white">{post.user.username}</p>
          <p className="text-xs text-gray-400">
            {formatDistanceToNow(new Date(post.created_at))} ago
          </p>
        </div>
      </div>

      <img
        src={post.image_url}
        alt="Post"
        className="w-full rounded-xl mb-3 object-cover max-h-[400px]"
      />

      {post.caption && <p className="text-gray-200">{post.caption}</p>}
    </div>
  )
}

export default PostCard
