import type { Message } from './types'

const API_KEY = import.meta.env.VITE_ZHIPU_API_KEY as string
const API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions'

type ChatContent =
  | string
  | Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }>

interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: ChatContent
}

function hasImageInMessages(messages: Message[]): boolean {
  return messages.some((m) => m.image)
}

function buildChatMessages(messages: Message[], systemPrompt?: string): ChatMessage[] {
  const chatMessages: ChatMessage[] = []

  if (systemPrompt) {
    chatMessages.push({ role: 'system', content: systemPrompt })
  }

  for (const msg of messages) {
    if (msg.role === 'user' && msg.image) {
      chatMessages.push({
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: msg.image } },
          { type: 'text', text: msg.content || '请描述这张图片' },
        ],
      })
    } else {
      chatMessages.push({ role: msg.role, content: msg.content })
    }
  }

  return chatMessages
}

async function readSSEStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  onChunk: (text: string) => void,
): Promise<void> {
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || !trimmed.startsWith('data:')) continue

        const data = trimmed.slice(5).trim()
        if (data === '[DONE]') return

        try {
          const parsed = JSON.parse(data)
          const delta = parsed.choices?.[0]?.delta?.content
          if (delta) {
            onChunk(delta)
          }
        } catch {
          // 跳过无法解析的行
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}

export async function streamChat(
  messages: Message[],
  onChunk: (text: string) => void,
  signal?: AbortSignal,
  systemPrompt?: string,
): Promise<void> {
  if (!API_KEY) {
    throw new Error('API Key 未配置，请在 .env 文件中设置 VITE_ZHIPU_API_KEY')
  }

  const useVision = hasImageInMessages(messages)
  const model = useVision ? 'glm-4v-flash' : 'glm-4-flash'
  const chatMessages = buildChatMessages(messages, systemPrompt)

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages: chatMessages,
      stream: true,
    }),
    signal,
  })

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '')
    throw new Error(`API 请求失败 (${response.status}): ${errorBody || response.statusText}`)
  }

  const reader = response.body?.getReader()
  if (!reader) {
    throw new Error('无法读取响应流')
  }

  await readSSEStream(reader, onChunk)
}
