import { useState } from 'react'
import { ROLE_PRESETS } from '../roles'
import type { RolePreset } from '../types'

interface RoleSelectorProps {
  currentPrompt: string
  onSelect: (prompt: string) => void
}

function RoleSelector({ currentPrompt, onSelect }: RoleSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [customPrompt, setCustomPrompt] = useState('')
  const [showCustom, setShowCustom] = useState(false)

  const currentRole =
    ROLE_PRESETS.find((r) => r.prompt === currentPrompt) ?? null

  const handleSelect = (preset: RolePreset) => {
    onSelect(preset.prompt)
    setIsOpen(false)
    setShowCustom(false)
  }

  const handleCustomSubmit = () => {
    if (customPrompt.trim()) {
      onSelect(customPrompt.trim())
      setIsOpen(false)
      setShowCustom(false)
      setCustomPrompt('')
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 text-xs text-white/60 hover:text-accent transition-colors px-2 py-1 rounded-lg hover:bg-white/5"
        title="设置 AI 角色"
      >
        <span className="text-sm">{currentRole?.icon ?? '⚙️'}</span>
        <span className="hidden sm:inline">
          {currentRole?.name ?? '自定义角色'}
        </span>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-50"
            onClick={() => {
              setIsOpen(false)
              setShowCustom(false)
            }}
          />
          <div className="absolute top-full right-0 mt-1 z-50 w-64 bg-surface rounded-xl shadow-lg border border-stroke overflow-hidden">
            <div className="p-2 border-b border-stroke">
              <p className="text-[11px] text-navy-light/50 px-2 py-1">
                选择 AI 角色
              </p>
            </div>

            <div className="p-1.5 max-h-64 overflow-y-auto">
              {ROLE_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => handleSelect(preset)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-colors ${
                    currentPrompt === preset.prompt
                      ? 'bg-accent/15 text-navy'
                      : 'text-navy-light hover:bg-cream-dark'
                  }`}
                >
                  <span className="text-lg">{preset.icon}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{preset.name}</p>
                    <p className="text-[11px] text-navy-light/50 truncate">
                      {preset.prompt.slice(0, 30)}...
                    </p>
                  </div>
                </button>
              ))}
            </div>

            <div className="p-2 border-t border-stroke">
              {showCustom ? (
                <div className="flex flex-col gap-1.5">
                  <textarea
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="输入自定义系统提示词..."
                    rows={3}
                    className="w-full text-xs text-navy bg-cream rounded-lg px-3 py-2 border border-stroke outline-none focus:border-accent resize-none"
                  />
                  <button
                    onClick={handleCustomSubmit}
                    disabled={!customPrompt.trim()}
                    className="text-xs font-medium bg-accent text-navy rounded-lg py-1.5 hover:bg-accent-hover disabled:opacity-40 transition-colors"
                  >
                    确认
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowCustom(true)}
                  className="w-full text-xs text-navy-light/60 hover:text-navy py-1.5 transition-colors"
                >
                  ✏️ 自定义提示词
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default RoleSelector
