import { useState, useEffect, useRef, useMemo } from 'react'
import type { Conversation } from '../types'

interface SidebarProps {
  conversations: Conversation[]
  activeId: string
  onSelect: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  onExport: (id: string) => void
  onRename: (id: string, title: string) => void
  isOpen: boolean
  onClose: () => void
}

function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onExport,
  onRename,
  isOpen,
  onClose,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const editInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editingId) {
      editInputRef.current?.focus()
      editInputRef.current?.select()
    }
  }, [editingId])

  const sortedConversations = useMemo(
    () => [...conversations].sort((a, b) => b.updatedAt - a.updatedAt),
    [conversations],
  )

  const startEdit = (conv: Conversation): void => {
    setEditingId(conv.id)
    setEditValue(conv.title)
  }

  const commitEdit = (): void => {
    if (!editingId) return
    const trimmed = editValue.trim()
    if (trimmed) {
      onRename(editingId, trimmed)
    }
    setEditingId(null)
    setEditValue('')
  }

  const cancelEdit = (): void => {
    setEditingId(null)
    setEditValue('')
  }

  const handleDelete = (conv: Conversation): void => {
    const confirmed = window.confirm(
      `确定要删除对话「${conv.title}」吗？此操作不可恢复。`,
    )
    if (confirmed) onDelete(conv.id)
  }

  return (
    <>
      {/* 遮罩层 (移动端) */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="对话会话列表"
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-navy flex flex-col transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* 新建对话 */}
        <div className="p-3 border-b border-white/10">
          <button
            type="button"
            onClick={() => {
              onNew()
              onClose()
            }}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent text-navy text-sm font-semibold py-2.5 hover:bg-accent-hover active:scale-[0.98] transition-all focus:outline-none focus:ring-2 focus:ring-accent/50"
          >
            <span className="text-base" aria-hidden="true">
              +
            </span>
            新建对话
          </button>
        </div>

        {/* 对话列表 */}
        <nav
          aria-label="历史对话"
          className="flex-1 overflow-y-auto py-2 scrollbar-thin"
        >
          {sortedConversations.length === 0 && (
            <p className="text-center text-white/30 text-xs mt-8">暂无对话</p>
          )}

          <ul>
            {sortedConversations.map((conv) => {
              const isActive = conv.id === activeId
              const isEditing = editingId === conv.id

              return (
                <li key={conv.id} className="relative mx-2 mb-1">
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2 bottom-2 w-0.5 bg-accent rounded-r-full"
                    />
                  )}

                  <div
                    className={`group flex items-center gap-2 px-3 py-2.5 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-white/15 text-white'
                        : 'text-white/60 hover:bg-white/10 hover:text-white/80'
                    }`}
                  >
                    <span className="text-base shrink-0" aria-hidden="true">
                      💬
                    </span>

                    {isEditing ? (
                      <input
                        ref={editInputRef}
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={commitEdit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit()
                          if (e.key === 'Escape') cancelEdit()
                        }}
                        aria-label="对话标题"
                        maxLength={100}
                        className="flex-1 min-w-0 bg-white/10 border border-white/20 rounded px-2 py-1 text-sm text-white outline-none focus:border-accent"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(conv.id)
                          onClose()
                        }}
                        onDoubleClick={() => startEdit(conv)}
                        className="flex-1 min-w-0 text-left focus:outline-none"
                        aria-current={isActive ? 'page' : undefined}
                        aria-label={`打开对话 ${conv.title}，共 ${conv.messages.length} 条消息`}
                        title="双击重命名"
                      >
                        <p className="text-sm truncate">{conv.title}</p>
                        <p className="text-[11px] text-white/30 mt-0.5">
                          {conv.messages.length} 条消息
                        </p>
                      </button>
                    )}

                    {!isEditing && (
                      <div className="shrink-0 flex gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            startEdit(conv)
                          }}
                          className="p-1 rounded text-white/40 hover:text-accent"
                          title="重命名"
                          aria-label={`重命名对话 ${conv.title}`}
                        >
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
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onExport(conv.id)
                          }}
                          disabled={conv.messages.length === 0}
                          className="p-1 rounded text-white/40 hover:text-accent disabled:opacity-30 disabled:hover:text-white/40"
                          title="导出"
                          aria-label={`导出对话 ${conv.title}`}
                        >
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
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDelete(conv)
                          }}
                          className="p-1 rounded text-white/40 hover:text-red-400"
                          title="删除"
                          aria-label={`删除对话 ${conv.title}`}
                        >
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
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* 底部信息 */}
        <div className="p-3 border-t border-white/10 text-white/30 text-[11px] text-center">
          AI 聊天助手
        </div>
      </aside>
    </>
  )
}

export default Sidebar
