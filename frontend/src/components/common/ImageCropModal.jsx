import { useState, useCallback } from 'react'
import Cropper from 'react-easy-crop'
import './ImageCropModal.css'

function ImageCropModal({
    imageSrc,
    fileName = 'product.jpg',
    onCropComplete,
    onCancel
}) {
    const [crop, setCrop] = useState({ x: 0, y: 0 })
    const [zoom, setZoom] = useState(1)
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null)

    const onCropAreaDone = useCallback((_, pixels) => {
        setCroppedAreaPixels(pixels)
    }, [])

    // Crop & Resize to 800x800 before upload
    const handleApplyCrop = () => {
        if (!croppedAreaPixels) return

        const image = new Image()
        image.src = imageSrc
        image.onload = () => {
            const outputSize = 800
            const canvas = document.createElement('canvas')
            canvas.width = outputSize
            canvas.height = outputSize
            const ctx = canvas.getContext('2d')

            ctx.drawImage(
                image,
                croppedAreaPixels.x,
                croppedAreaPixels.y,
                croppedAreaPixels.width,
                croppedAreaPixels.height,
                0,
                0,
                outputSize,
                outputSize
            )

            canvas.toBlob(
                (blob) => {
                    if (!blob) return
                    const croppedFile = new File(
                        [blob],
                        fileName.replace(/\.\w+$/, '.jpg'),
                        {
                            type: 'image/jpeg'
                        }
                    )
                    onCropComplete(croppedFile)
                },
                'image/jpeg',
                0.9
            )
        }
    }

    return (
        <div className="crop-modal-backdrop">
            <div className="crop-modal">
                <h3>Crop & Resize Image</h3>

                <div className="crop-container">
                    <Cropper
                        image={imageSrc}
                        crop={crop}
                        zoom={zoom}
                        aspect={1}
                        onCropChange={setCrop}
                        onZoomChange={setZoom}
                        onCropComplete={onCropAreaDone}
                    />
                </div>

                <div className="crop-controls">
                    <label>Zoom: {zoom.toFixed(1)}x</label>
                    <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.1}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                    />
                </div>

                <div className="crop-actions">
                    <button
                        type="button"
                        className="edit-btn"
                        onClick={onCancel}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="category-add-btn"
                        onClick={handleApplyCrop}
                    >
                        Crop & Save
                    </button>
                </div>
            </div>
        </div>
    )
}

export default ImageCropModal
