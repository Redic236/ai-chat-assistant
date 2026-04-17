import { memo, useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { SyntaxHighlighter } from '../syntax'
import type { Message } from '../types'
import CopyButton from './CopyButton'
import IconButton from './IconButton'
import ImageLightbox from './ImageLightbox'

interface MessageBubbleProps {
  message: Message
  onEdit?: (newContent: string) => void
  onDelete?: () => void
}

const EditIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-3.5 h-3.5"
    aria-hidden="true"
  >
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
)

const DeleteIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-3.5 h-3.5"
    aria-hidden="true"
  >
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
  </svg>
)

function MessageBubbleComponent({ message, onEdit, onDelete }: MessageBubbleProps) {
  const isUser = message.role === 'user'
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(message.content)
  const editTextareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (isEditing && editTextareaRef.current) {
      const el = editTextareaRef.current
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
      el.style.height = 'auto'
      el.style.height = `${Math.min(el.scrollHeight, 200)}px`
    }
  }, [isEditing])

  const handleEditStart = () => {
    setEditValue(message.content)
    setIsEditing(true)
  }

  const handleEditCancel = () => {
    setIsEditing(false)
    setEditValue(message.content)
  }

  const handleEditSubmit = () => {
    const trimmed = editValue.trim()
    if (!trimmed || trimmed === message.content) {
      handleEditCancel()
      return
    }
    setIsEditing(false)
    onEdit?.(trimmed)
  }

  const handleDelete = () => {
    if (window.confirm('确定要删除这条消息吗？')) {
      onDelete?.()
    }
  }

  return (
    <>
      <div
        className={`flex ${
          isUser ? 'justify-end' : 'justify-start'
        } mb-3 group animate-fadeIn`}
      >
        {!isUser && (
          <div
            aria-hidden="true"
            className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-navy text-xs font-bold shrink-0 mt-1 shadow-sm"
          >
            AI
          </div>
        )}

        <div
          className={`mx-2 max-w-[75%] min-w-0 ${
            isUser ? 'items-end' : 'items-start'
          } flex flex-col`}
        >
          {isEditing ? (
            <div className="w-full bg-cream border border-accent rounded-2xl px-3 py-2 shadow-sm">
              <textarea
                ref={editTextareaRef}
                value={editValue}
                onChange={(e) => {
                  setEditValue(e.target.value)
                  const el = e.target
                  el.style.height = 'auto'
                  el.style.height = `${Math.min(el.scrollHeight, 200)}px`
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault()
                    handleEditSubmit()
                  } else if (e.key === 'Escape') {
                    handleEditCancel()
                  }
                }}
                aria-label="编辑消息"
                className="w-full resize-none bg-transparent text-navy text-[15px] leading-relaxed outline-none placeholder:text-navy-light/40"
                placeholder="编辑消息后保存..."
              />
              <div className="flex justify-end gap-1.5 mt-1.5">
                <button
                  type="button"
                  onClick={handleEditCancel}
                  className="text-xs px-3 py-1 rounded-lg text-navy-light hover:bg-stroke transition-colors focus:outline-none focus:ring-2 focus:ring-accent/40"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleEditSubmit}
                  disabled={
                    !editValue.trim() || editValue.trim() === message.content
                  }
                  className="text-xs px-3 py-1 rounded-lg bg-accent text-navy font-semibold hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-accent/40"
                >
                  保存并重新提问
                </button>
              </div>
              <p className="text-[10px] text-navy-light/40 mt-1">
                Ctrl+Enter 保存，Esc 取消
              </p>
            </div>
          ) : (
            <div
              className={`relative px-3.5 py-2 ${
                isUser
                  ? 'bg-navy text-white rounded-2xl rounded-tr-sm shadow-sm'
                  : 'bg-surface text-navy rounded-2xl rounded-tl-sm shadow-sm border border-stroke'
              }`}
            >
              {message.image && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="查看大图"
                  className="block mb-2 rounded-lg overflow-hidden focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <img
                    src={message.image}
                    alt="用户上传的图片"
                    className="max-w-full max-h-48 rounded-lg hover:opacity-90 transition-opacity cursor-zoom-in"
                    loading="lazy"
                  />
                </button>
              )}

              {isUser ? (
                message.content && (
                  <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
                    {message.content}
                  </p>
                )
              ) : (
                <div className="prose prose-sm max-w-none prose-p:my-1 prose-pre:my-2 prose-ul:my-1 prose-ol:my-1 prose-headings:my-1.5 prose-li:my-0.5 prose-headings:text-navy prose-strong:text-navy">
                  <ReactMarkdown
                    components={{
                      code({ className, children, ...props }) {
                        const match = /language-(\w+)/.exec(className ?? '')
                        const codeString = String(children).replace(/\n$/, '')

                        if (match) {
                          return (
                            <div className="relative group/code">
                              <div className="flex items-center justify-between bg-navy text-cream/60 text-xs px-4 py-1.5 rounded-t-lg">
                                <span className="font-medium">{match[1]}</span>
                                <CopyButton
                                  text={codeString}
                                  label="复制代码"
                                  showLabel
                                  className="text-cream/50 hover:text-accent"
                                />
                              </div>
                              <SyntaxHighlighter
                                style={oneDark}
                                language={match[1]}
                                PreTag="div"
                                customStyle={{
                                  margin: 0,
                                  borderRadius: '0 0 8px 8px',
                                  fontSize: '13px',
                                  background: '#1e2235',
                                  overflowX: 'auto',
                                  maxWidth: '100%',
                                }}
                              >
                                {codeString}
                              </SyntaxHighlighter>
                            </div>
                          )
                        }

                        return (
                          <code
                            className="bg-accent/20 text-navy px-1.5 py-0.5 rounded text-[13px] font-medium"
                            {...props}
                          >
                            {children}
                          </code>
                        )
                      },
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          )}

          {/* 操作区：时间 + 图标 */}
          {!isEditing && (
            <div
              className={`flex items-center gap-1 mt-1 px-1 text-navy-light/50 ${
                isUser ? 'flex-row-reverse' : ''
              }`}
            >
              <span className="text-[10px]">
                {new Date(message.timestamp).toLocaleTimeString('zh-CN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <div className="flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                {message.content && (
                  <CopyButton
                    text={message.content}
                    className="text-navy-light/50 hover:text-accent p-1.5 rounded-md hover:bg-cream-dark"
                  />
                )}
                {isUser && onEdit && (
                  <IconButton
                    onClick={handleEditStart}
                    label="编辑并重新提问"
                    className="text-navy-light/50 hover:text-accent hover:bg-cream-dark"
                  >
                    <EditIcon />
                  </IconButton>
                )}
                {onDelete && (
                  <IconButton
                    onClick={handleDelete}
                    label="删除此消息"
                    className="text-navy-light/50 hover:text-red-500 hover:bg-cream-dark"
                  >
                    <DeleteIcon />
                  </IconButton>
                )}
              </div>
            </div>
          )}
        </div>

        {isUser && (
          <div
            aria-hidden="true"
            className="w-8 h-8 rounded-full bg-navy-light flex items-center justify-center text-white text-xs font-bold shrink-0 mt-1 shadow-sm"
          >
            我
          </div>
        )}
      </div>

      {lightboxOpen && message.image && (
        <ImageLightbox
          src={message.image}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  )
}

const MessageBubble = memo(MessageBubbleComponent, (prev, next) => {
  return (
    prev.message.content === next.message.content &&
    prev.message.timestamp === next.message.timestamp &&
    prev.message.image === next.message.image &&
    prev.onEdit === next.onEdit &&
    prev.onDelete === next.onDelete
  )
})

export default MessageBubble
