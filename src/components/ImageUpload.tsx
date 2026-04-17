import { useRef } from 'react'

interface ImageUploadProps {
  onImageSelect: (base64: string) => void
  onError?: (message: string) => void
  disabled?: boolean
}

const MAX_SIZE_MB = 4

function ImageUpload({ onImageSelect, onError, disabled = false }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      onError?.(`图片大小不能超过 ${MAX_SIZE_MB}MB`)
      e.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      onImageSelect(result)
    }
    reader.onerror = () => {
      onError?.('图片读取失败，请重试')
    }
    reader.readAsDataURL(file)

    e.target.value = ''
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        aria-label="上传图片"
        className="shrink-0 p-2.5 rounded-xl bg-cream-dark text-navy-light hover:bg-stroke hover:text-navy transition-all disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-accent/50"
        title="上传图片"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      </button>
    </>
  )
}

export default ImageUpload
