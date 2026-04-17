import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useLayoutEffect,
  useMemo,
} from 'react'
import type { Message, Conversation } from '../types'
import { ROLE_PRESETS, SUGGESTIONS } from '../roles'
import { streamChat } from '../api'
import {
  loadConversations,
  saveConversations,
  createConversation,
  exportAsMarkdown,
  downloadFile,
  sanitizeFilename,
} from '../storage'
import MessageBubble from './MessageBubble'
import RoleSelector from './RoleSelector'
import VoiceInput from './VoiceInput'
import ImageUpload from './ImageUpload'
import Sidebar from './Sidebar'

function initializeState(): { conversations: Conversation[]; activeId: string } {
  const loaded = loadConversations()
  if (loaded.length > 0) {
    return { conversations: loaded, activeId: loaded[0].id }
  }
  const first = createConversation()
  return { conversations: [first], activeId: first.id }
}

function ChatInterface() {
  const initial = useRef(initializeState()).current
  const [conversations, setConversations] = useState<Conversation[]>(
    initial.conversations,
  )
  const [activeId, setActiveId] = useState<string>(initial.activeId)
  const [input, setInput] = useState('')
  const [pendingImage, setPendingImage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showScrollBtn, setShowScrollBtn] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const assistantContentRef = useRef('')

  const activeConv =
    conversations.find((c) => c.id === activeId) ?? conversations[0]
  const messages = activeConv.messages

  // 防御：如果 activeId 不在 conversations 中，自动修复
  useEffect(() => {
    if (!conversations.find((c) => c.id === activeId) && conversations[0]) {
      setActiveId(conversations[0].id)
    }
  }, [conversations, activeId])

  // 持久化（推迟到流式结束后 / debounce，避免每 chunk 都 JSON.stringify）
  useEffect(() => {
    if (isLoading) return
    const timer = setTimeout(() => {
      const result = saveConversations(conversations)
      if (result === 'quota-exceeded') {
        setError('本地存储已满，请删除旧对话或减少图片后重试')
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [conversations, isLoading])

  // textarea 自动增高
  useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`
  }, [input])

  // 滚动到底部
  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({
      behavior: smooth ? 'smooth' : 'auto',
    })
  }, [])

  // 检测用户是否滚动离开底部
  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    setShowScrollBtn(distanceFromBottom > 120)
  }, [])

  // 消息更新时自动滚到底（流式中用 auto，其它 smooth）
  useEffect(() => {
    if (!showScrollBtn) {
      scrollToBottom(!isLoading)
    }
  }, [messages, showScrollBtn, scrollToBottom, isLoading])

  // 切换会话时立即滚到底
  useEffect(() => {
    scrollToBottom(false)
    setShowScrollBtn(false)
  }, [activeId, scrollToBottom])

  // 更新当前会话
  const updateActiveConv = useCallback(
    (updater: (conv: Conversation) => Conversation) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === activeId ? updater(c) : c)),
      )
    },
    [activeId],
  )

  // 发送消息
  const sendMessage = async (
    messageText: string,
    imageData: string | null,
    baseMessages: Message[] = messages,
  ) => {
    const trimmed = messageText.trim()
    if ((!trimmed && !imageData) || isLoading) return

    setError(null)

    const userMessage: Message = {
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
      ...(imageData ? { image: imageData } : {}),
    }

    const updatedMessages = [...baseMessages, userMessage]
    const assistantMessage: Message = {
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    }
    assistantContentRef.current = ''

    const isFirstMessage = baseMessages.length === 0
    const autoTitle = isFirstMessage
      ? trimmed.slice(0, 20) + (trimmed.length > 20 ? '...' : '')
      : undefined

    updateActiveConv((c) => ({
      ...c,
      messages: [...updatedMessages, assistantMessage],
      updatedAt: Date.now(),
      ...(autoTitle ? { title: autoTitle } : {}),
    }))

    setInput('')
    setPendingImage(null)
    setIsLoading(true)
    setShowScrollBtn(false)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      await streamChat(
        updatedMessages,
        (chunk) => {
          assistantContentRef.current += chunk
          updateActiveConv((c) => {
            const next = c.messages.slice(0, -1)
            next.push({
              ...c.messages[c.messages.length - 1],
              content: assistantContentRef.current,
            })
            return { ...c, messages: next, updatedAt: Date.now() }
          })
        },
        controller.signal,
        activeConv.systemPrompt,
      )
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return
      const errorMessage =
        err instanceof Error ? err.message : '发送失败，请重试'
      setError(errorMessage)
      updateActiveConv((c) => {
        const last = c.messages[c.messages.length - 1]
        if (last?.role === 'assistant' && !last.content) {
          return { ...c, messages: c.messages.slice(0, -1) }
        }
        return c
      })
    } finally {
      setIsLoading(false)
      abortRef.current = null
    }
  }

  const handleSend = () => {
    sendMessage(input, pendingImage)
  }

  const handleStop = useCallback(() => {
    abortRef.current?.abort()
    setIsLoading(false)
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // 会话管理
  const handleNewConversation = useCallback(() => {
    if (isLoading) {
      abortRef.current?.abort()
      setIsLoading(false)
    }
    const conv = createConversation()
    setConversations((prev) => [conv, ...prev])
    setActiveId(conv.id)
    setError(null)
    setInput('')
    setPendingImage(null)
  }, [isLoading])

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id)
      if (next.length === 0) {
        const fresh = createConversation()
        setActiveId(fresh.id)
        return [fresh]
      }
      if (id === activeId) {
        setActiveId(next[0].id)
      }
      return next
    })
    setError(null)
  }

  const handleExportConversation = (id: string) => {
    const conv = conversations.find((c) => c.id === id)
    if (!conv || conv.messages.length === 0) return
    const md = exportAsMarkdown(conv)
    downloadFile(md, `${sanitizeFilename(conv.title)}.md`)
  }

  const handleRenameConversation = (id: string, title: string) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, title, updatedAt: Date.now() } : c,
      ),
    )
  }

  const handleDeleteMessage = (index: number) => {
    updateActiveConv((c) => ({
      ...c,
      messages: c.messages.filter((_, i) => i !== index),
      updatedAt: Date.now(),
    }))
  }

  const handleEditMessage = (index: number, newContent: string) => {
    if (isLoading) {
      abortRef.current?.abort()
      setIsLoading(false)
    }
    const base = messages.slice(0, index)
    const originalImage = messages[index]?.image ?? null
    sendMessage(newContent, originalImage, base)
  }

  const handleSystemPromptChange = (prompt: string) => {
    updateActiveConv((c) => ({
      ...c,
      systemPrompt: prompt,
      updatedAt: Date.now(),
    }))
  }

  // 全局快捷键
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
      const mod = isMac ? e.metaKey : e.ctrlKey
      const target = e.target as HTMLElement
      const isInInput =
        target.tagName === 'INPUT' || target.tagName === 'TEXTAREA'

      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        handleNewConversation()
      } else if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        setSidebarOpen((v) => !v)
      } else if (e.key === 'Escape') {
        if (isLoading) {
          handleStop()
        } else if (sidebarOpen) {
          setSidebarOpen(false)
        } else if (isInInput) {
          target.blur()
        }
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleNewConversation, handleStop, isLoading, sidebarOpen])

  const currentRole = useMemo(
    () => ROLE_PRESETS.find((r) => r.prompt === activeConv.systemPrompt),
    [activeConv.systemPrompt],
  )
  const suggestions = currentRole ? SUGGESTIONS[currentRole.name] ?? [] : []

  return (
    <div className="flex h-screen bg-cream">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={(id) => {
          if (isLoading) {
            abortRef.current?.abort()
            setIsLoading(false)
          }
          setActiveId(id)
          setError(null)
          setPendingImage(null)
        }}
        onNew={handleNewConversation}
        onDelete={handleDeleteConversation}
        onExport={handleExportConversation}
        onRename={handleRenameConversation}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* 顶部栏 */}
        <header className="bg-navy px-4 py-3 flex items-center justify-between shrink-0 shadow-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="打开会话列表"
              className="lg:hidden text-white/60 hover:text-white p-1 shrink-0 focus:outline-none focus:ring-2 focus:ring-accent/50 rounded"
              title="打开会话列表 (Ctrl+B)"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="w-5 h-5"
                aria-hidden="true"
              >
                <path d="M3 12h18M3 6h18M3 18h18" />
              </svg>
            </button>
            <span className="text-base shrink-0" aria-hidden="true">
              {currentRole?.icon ?? '⚙️'}
            </span>
            <div className="min-w-0">
              <h1 className="text-sm font-medium text-white truncate">
                {activeConv.title}
              </h1>
              {messages.length > 0 && (
                <p className="text-[11px] text-white/40">
                  {messages.length} 条消息
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <RoleSelector
              currentPrompt={activeConv.systemPrompt}
              onSelect={handleSystemPromptChange}
            />
            <button
              type="button"
              onClick={() => handleExportConversation(activeId)}
              disabled={messages.length === 0}
              aria-label="导出当前对话为 Markdown"
              className="text-xs text-white/60 hover:text-accent transition-colors px-2 py-1 rounded-lg hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-white/60 focus:outline-none focus:ring-2 focus:ring-accent/50"
              title="导出对话"
            >
              ↓ 导出
            </button>
          </div>
        </header>

        {/* 消息列表 */}
        <main
          ref={scrollContainerRef}
          onScroll={handleScroll}
          aria-label="消息列表"
          className="relative flex-1 overflow-y-auto px-4 py-6 bg-cream scrollbar-thin"
        >
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-4 animate-slideUp">
              <span className="text-6xl" aria-hidden="true">
                {currentRole?.icon ?? '👋'}
              </span>
              <div className="text-center">
                <p className="text-navy text-base font-medium">
                  {currentRole?.name ?? 'AI 助手'}
                </p>
                <p className="text-navy-light/60 text-xs mt-1 max-w-xs">
                  支持文字、语音输入和图片识别
                </p>
              </div>
              {suggestions.length > 0 && (
                <div
                  className="flex flex-wrap gap-2 justify-center max-w-lg mt-2"
                  role="list"
                  aria-label="快捷问题建议"
                >
                  {suggestions.map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => sendMessage(s, null)}
                      className="text-xs text-navy-light bg-surface border border-stroke rounded-full px-3 py-1.5 hover:border-accent hover:text-navy hover:bg-accent/5 transition-all focus:outline-none focus:ring-2 focus:ring-accent/50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="max-w-3xl mx-auto">
            {messages.map((msg, index) => {
              const isLastAndLoading =
                isLoading && index === messages.length - 1 && msg.role === 'assistant'
              return (
                <MessageBubble
                  key={`${activeId}-${msg.timestamp}-${index}`}
                  message={msg}
                  onEdit={
                    msg.role === 'user' && !isLoading
                      ? (newContent) => handleEditMessage(index, newContent)
                      : undefined
                  }
                  onDelete={
                    !isLastAndLoading
                      ? () => handleDeleteMessage(index)
                      : undefined
                  }
                />
              )
            })}

            {isLoading && messages[messages.length - 1]?.content === '' && (
              <div
                className="flex justify-start mb-4 animate-fadeIn"
                aria-live="polite"
                aria-label="AI 正在思考"
              >
                <div
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-navy text-sm font-bold shrink-0 mt-1 shadow-sm"
                >
                  AI
                </div>
                <div className="mx-2.5 px-4 py-3 rounded-2xl rounded-tl-sm bg-surface text-navy-light shadow-sm border border-stroke">
                  <span
                    aria-hidden="true"
                    className="inline-flex gap-1 text-lg text-navy-light/50"
                  >
                    <span className="animate-bounce" style={{ animationDelay: '0ms' }}>·</span>
                    <span className="animate-bounce" style={{ animationDelay: '150ms' }}>·</span>
                    <span className="animate-bounce" style={{ animationDelay: '300ms' }}>·</span>
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* 滚动到底部按钮 */}
          {showScrollBtn && (
            <button
              type="button"
              onClick={() => {
                scrollToBottom()
                setShowScrollBtn(false)
              }}
              aria-label="回到底部"
              className="sticky bottom-4 left-1/2 -translate-x-1/2 bg-surface border border-stroke text-navy rounded-full w-9 h-9 flex items-center justify-center shadow-md hover:shadow-lg hover:bg-accent hover:border-accent transition-all animate-popIn focus:outline-none focus:ring-2 focus:ring-accent/50"
              title="回到底部"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          )}
        </main>

        {/* 错误提示 */}
        {error && (
          <div
            role="alert"
            className="px-4 py-2.5 bg-red-50 border-t border-red-200 text-red-600 text-sm flex items-center gap-2 animate-fadeIn"
          >
            <span aria-hidden="true">⚠️</span>
            <span className="flex-1">{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="关闭错误提示"
              className="text-red-400 hover:text-red-600 text-xs"
            >
              ✕
            </button>
          </div>
        )}

        {/* 图片预览 */}
        {pendingImage && (
          <div className="px-4 py-2 bg-surface border-t border-stroke flex items-center gap-3 animate-fadeIn">
            <img
              src={pendingImage}
              alt="待发送图片"
              className="w-16 h-16 object-cover rounded-lg border border-stroke"
            />
            <span className="text-xs text-navy-light/60">
              图片已准备好，输入问题后发送
            </span>
            <button
              type="button"
              onClick={() => setPendingImage(null)}
              aria-label="移除图片"
              className="ml-auto text-xs text-red-400 hover:text-red-600"
            >
              移除
            </button>
          </div>
        )}

        {/* 底部输入区 */}
        <footer className="bg-surface border-t border-stroke px-4 py-3 shrink-0">
          <div className="flex items-end gap-2 max-w-3xl mx-auto">
            <ImageUpload
              onImageSelect={setPendingImage}
              onError={setError}
              disabled={isLoading}
            />
            <VoiceInput
              onResult={(text) =>
                setInput((prev) => (prev ? `${prev} ${text}` : text))
              }
              disabled={isLoading}
            />
            <label htmlFor="message-input" className="sr-only">
              输入消息
            </label>
            <textarea
              id="message-input"
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              placeholder="输入消息... (Enter 发送, Shift+Enter 换行)"
              rows={1}
              aria-label="消息输入框"
              className="flex-1 resize-none rounded-xl border border-stroke bg-cream px-4 py-2.5 text-sm leading-relaxed text-navy outline-none placeholder:text-navy-light/40 focus:border-accent focus:ring-2 focus:ring-accent/30 disabled:opacity-50 disabled:cursor-not-allowed overflow-y-auto transition-all"
              style={{ minHeight: '42px', maxHeight: '128px' }}
            />
            {isLoading ? (
              <button
                type="button"
                onClick={handleStop}
                aria-label="停止生成 (Esc)"
                className="shrink-0 rounded-xl bg-red-500 text-white px-5 py-2.5 text-sm font-semibold hover:bg-red-600 active:scale-95 transition-all shadow-sm flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-red-400"
                title="停止生成 (Esc)"
              >
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 bg-white rounded-sm"
                />
                停止
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim() && !pendingImage}
                aria-label="发送消息"
                className="shrink-0 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-navy hover:bg-accent-hover active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-accent/50"
              >
                发送
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  )
}

export default ChatInterface
