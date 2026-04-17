export interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  image?: string // base64 data URL for vision
}

export interface Conversation {
  id: string
  title: string
  messages: Message[]
  systemPrompt: string
  createdAt: number
  updatedAt: number
}

export interface RolePreset {
  name: string
  icon: string
  prompt: string
}
