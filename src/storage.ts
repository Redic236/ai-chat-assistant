import type { Conversation } from './types'
import { DEFAULT_ROLE } from './roles'

const STORAGE_KEY = 'chat-conversations'
const ILLEGAL_FILENAME_CHARS = /[\\/:*?"<>|\x00-\x1f]/g

export type SaveResult = 'success' | 'quota-exceeded' | 'error'

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

export function createConversation(
  title?: string,
  systemPrompt?: string,
): Conversation {
  const now = Date.now()
  return {
    id: generateId(),
    title: title ?? '新对话',
    messages: [],
    systemPrompt: systemPrompt ?? DEFAULT_ROLE.prompt,
    createdAt: now,
    updatedAt: now,
  }
}

export function loadConversations(): Conversation[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return []
    const parsed = JSON.parse(stored)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveConversations(conversations: Conversation[]): SaveResult {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations))
    return 'success'
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      return 'quota-exceeded'
    }
    return 'error'
  }
}

export function sanitizeFilename(name: string): string {
  const cleaned = name.replace(ILLEGAL_FILENAME_CHARS, '_').trim()
  return cleaned.slice(0, 100) || '对话'
}

export function exportAsMarkdown(conversation: Conversation): string {
  const lines: string[] = [
    `# ${conversation.title}`,
    '',
    `> 创建时间：${new Date(conversation.createdAt).toLocaleString('zh-CN')}`,
    '',
    '---',
    '',
  ]

  for (const msg of conversation.messages) {
    const sender = msg.role === 'user' ? '👤 用户' : '🤖 AI'
    const time = new Date(msg.timestamp).toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
    })
    lines.push(`### ${sender}  \`${time}\``)
    lines.push('')
    if (msg.image) {
      lines.push(`![用户上传的图片](${msg.image})`)
      lines.push('')
    }
    lines.push(msg.content)
    lines.push('')
    lines.push('---')
    lines.push('')
  }

  return lines.join('\n')
}

export function downloadFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
