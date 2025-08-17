import React from 'react'
import { useNavigate } from 'react-router-dom'
import CameraCapture from '../components/Camera/CameraCapture'

const Capture: React.FC = () => {
  const navigate = useNavigate()

  const handleCapture = (imageUrl: string) => {
    console.log('Photo captured in Capture page:', imageUrl)
    // Navigate back to home after successful capture
    navigate('/')
  }

  const handleClose = () => {
    navigate('/')
  }

  return (
    <CameraCapture onCapture={handleCapture} onClose={handleClose} />
  )
}

export default Capture