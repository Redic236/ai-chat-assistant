import { Component } from 'react'
import type { ReactNode, ErrorInfo } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  errorMessage: string
}

class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorMessage: '' }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || '未知错误',
    }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // 生产环境可以上报到日志服务
  }

  handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' })
  }

  handleReload = (): void => {
    window.location.reload()
  }

  handleClearData = (): void => {
    if (
      window.confirm(
        '这将清除所有本地对话数据，确定要继续吗？（通常用于存储数据损坏的情况）',
      )
    ) {
      localStorage.removeItem('chat-conversations')
      window.location.reload()
    }
  }

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="h-screen flex items-center justify-center bg-cream p-6">
        <div className="max-w-md w-full bg-surface border border-stroke rounded-2xl p-8 shadow-sm text-center">
          <div className="text-5xl mb-4">😵</div>
          <h1 className="text-lg font-semibold text-navy mb-2">应用遇到错误</h1>
          <p className="text-sm text-navy-light/70 mb-6 break-words">
            {this.state.errorMessage}
          </p>
          <div className="flex flex-col gap-2">
            <button
              onClick={this.handleReset}
              className="bg-accent text-navy rounded-xl py-2.5 text-sm font-semibold hover:bg-accent-hover transition-colors"
            >
              尝试恢复
            </button>
            <button
              onClick={this.handleReload}
              className="bg-cream-dark text-navy rounded-xl py-2.5 text-sm font-medium hover:bg-stroke transition-colors"
            >
              刷新页面
            </button>
            <button
              onClick={this.handleClearData}
              className="text-navy-light/50 text-xs hover:text-red-500 transition-colors mt-2"
            >
              清除本地数据并重新加载
            </button>
          </div>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
