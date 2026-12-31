import { useEffect, useRef, useState } from 'react'
import { readPhoto, toPhotoDataUrl } from '../utils/files'
import { IconCamera } from './icons'

interface PhotoFieldProps {
  value: string
  onChange: (photoUrl: string) => void
}

/** Take a photo with the camera, or choose a file. */
export function PhotoField({ value, onChange }: PhotoFieldProps) {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  // Show the live picture, and switch the camera off when it is closed or the form goes away.
  useEffect(() => {
    if (!stream) return
    if (videoRef.current) videoRef.current.srcObject = stream
    return () => stream.getTracks().forEach((track) => track.stop())
  }, [stream])

  async function openCamera() {
    setError(null)
    // Phones and tablets have a better camera app of their own, and it also works without HTTPS.
    if (window.matchMedia('(pointer: coarse)').matches || !navigator.mediaDevices) {
      cameraInputRef.current?.click()
      return
    }
    try {
      const opened = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 } } })
      if (!mounted.current) {
        opened.getTracks().forEach((track) => track.stop())
        return
      }
      setReady(false)
      setStream(opened)
    } catch (err) {
      const denied = err instanceof DOMException && err.name === 'NotAllowedError'
      setError(denied ? 'Camera access is blocked. Allow it in the browser, then try again.' : 'No camera was found.')
    }
  }

  function takePhoto() {
    const video = videoRef.current
    if (!video) return
    onChange(toPhotoDataUrl(video, video.videoWidth, video.videoHeight))
    setStream(null)
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // so the same file can be chosen again
    if (!file) return
    setError(null)
    try {
      onChange(await readPhoto(file))
    } catch {
      setError('That file is not a photo this browser can open.')
    }
  }

  return (
    <div className="mb-4 flex flex-col gap-1.5" role="group" aria-label="Photo">
      <span className="font-medium">Photo</span>
      {stream ? (
        <>
          <video
            ref={videoRef}
            className="aspect-[4/3] w-full rounded-lg bg-ink object-cover"
            autoPlay
            playsInline
            muted
            onLoadedData={() => setReady(true)}
          />
          <div className="flex gap-2">
            <button type="button" className="primary flex-1" onClick={takePhoto} disabled={!ready}>
              <IconCamera size={16} />
              Take photo
            </button>
            <button type="button" onClick={() => setStream(null)}>
              Cancel
            </button>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-3.5">
          {value && <img src={value} alt="" className="size-24 shrink-0 rounded-lg object-cover" />}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={openCamera}>
              <IconCamera size={16} />
              Use camera
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()}>
              Choose file
            </button>
            {value && (
              <button type="button" className="danger" onClick={() => onChange('')}>
                Remove
              </button>
            )}
          </div>
        </div>
      )}
      {error && (
        <p className="error-text my-0" role="alert">
          {error}
        </p>
      )}
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" hidden onChange={handleFile} />
      <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFile} />
    </div>
  )
}
