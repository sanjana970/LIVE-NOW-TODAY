import React, { useRef, useState, useCallback, useEffect } from 'react'
import { Camera, Send, X, Repeat } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import toast from 'react-hot-toast'

interface CameraCaptureProps {
  onCapture?: (imageUrl: string) => void
  onClose?: () => void
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { user } = useAuth()

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user')
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [caption, setCaption] = useState('')
  const [uploading, setUploading] = useState(false)
  const [stream, setStream] = useState<MediaStream | null>(null)

  const startCamera = useCallback(async (mode = facingMode) => {
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      if (videoRef.current) {
        videoRef.current.srcObject = newStream
        await videoRef.current.play()
      }
      setStream(newStream)
    } catch (error) {
      console.error('Camera access error:', error)
      toast.error('Camera permission denied or unavailable.')
    }
  }, [facingMode])

  const stopCamera = useCallback(() => {
    stream?.getTracks().forEach((track) => track.stop())
    if (videoRef.current) videoRef.current.srcObject = null
    setStream(null)
  }, [stream])

  const flipCamera = async () => {
    const newMode = facingMode === 'user' ? 'environment' : 'user'
    setFacingMode(newMode)
    stopCamera()
    setTimeout(() => startCamera(newMode), 300)
  }

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const image = canvas.toDataURL('image/jpeg', 0.8)
      setCapturedImage(image)
      stopCamera()
    }
  }

  const uploadAndSharePhoto = async () => {
    if (!capturedImage || !user) return

    setUploading(true)
    try {
      const response = await fetch(capturedImage)
      const blob = await response.blob()
      const fileName = `${user.id}/${Date.now()}.jpg`

      const { error: uploadError } = await supabase.storage
        .from('posts')
        .upload(fileName, blob, { contentType: 'image/jpeg' })

      if (uploadError) throw uploadError

      const { data: urlData } = supabase.storage.from('posts').getPublicUrl(fileName)

      const { error: postError } = await supabase.from('posts').insert([
        {
          user_id: user.id,
          image_url: urlData.publicUrl,
          caption: caption.trim() || null,
        },
      ])

      if (postError) throw postError

      toast.success('Moment shared! 📸')
      setCapturedImage(null)
      setCaption('')
      onCapture?.(urlData.publicUrl)
    } catch (err) {
      console.error('Upload failed:', err)
      toast.error('Upload failed. Try again.')
    } finally {
      setUploading(false)
    }
  }

  useEffect(() => {
    startCamera()
    return () => stopCamera()
  }, [])

  return (
    <div className="fixed inset-0 z-[999] bg-black flex flex-col items-center justify-center">
      <div className="fixed top-4 left-4 right-4 z-[9999] flex justify-between items-center px-2">
        <h2 className="text-white text-lg font-bold">Take a Moment</h2>
        <div className="flex gap-2">
          <button
            onClick={flipCamera}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <Repeat size={22} className="text-white" />
          </button>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X size={22} className="text-white" />
          </button>
        </div>
      </div>

      {!capturedImage ? (
        <>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />

          <div className="absolute bottom-24 z-50">
            <button
              onClick={capturePhoto}
              className="w-20 h-20 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-all"
            >
              <Camera size={28} />
            </button>
          </div>
        </>
      ) : (
        <div className="w-full px-6 py-8 bg-black/90 backdrop-blur-md space-y-4 z-30">
          <img
            src={capturedImage}
            alt="Captured"
            className="w-full max-h-[60vh] object-contain rounded-xl border border-white/20"
          />
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Add a caption..."
            className="w-full px-4 py-3 bg-white/10 text-white placeholder-white/60 border border-white/20 rounded-xl resize-none"
            rows={3}
          />
          <button
            onClick={uploadAndSharePhoto}
            disabled={uploading}
            className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white py-4 rounded-xl font-bold hover:from-pink-600 hover:to-purple-700 disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            {uploading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Sharing...</span>
              </>
            ) : (
              <>
                <Send size={20} />
                <span>Share</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}

export default CameraCapture
