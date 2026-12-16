import gptMark from './gpt-mark.svg'

type Message = { role: 'user' | 'assistant'; content: string }

export const assistantName = '雨点'
export const assistantAvatar = `<span class="chat-avatar assistant-avatar" aria-hidden="true"><img src="${gptMark}" alt=""></span>`

const endpoint = import.meta.env.VITE_WORDMARK_AI_URL?.trim()
let messages: Message[] = []
let draft = ''
let pending: AbortController | null = null
let error = ''

export function assistantChat(
  escape: (value: string) => string,
  avatar: string,
) {
  return `
  <section class="assistant-panel" aria-label="聊天">
    <div class="chat-log" role="log" aria-label="对话">
      ${messages.length
        ? messages.map(({ role, content }) => role === 'user'
          ? `<div class="chat-message user">
            <div class="chat-bubble wrap">${escape(content)}</div>
            <span class="chat-avatar" role="img" aria-label="我的头像">${avatar}</span>
          </div>`
          : `<div class="chat-message assistant">
            ${assistantAvatar}
            <div class="chat-copy">
              <small>${assistantName}</small>
              <div class="chat-bubble wrap">${escape(content)}</div>
            </div>
          </div>`).join('')
        : '<p>可以用中文或英文提问。</p>'}
    </div>
    <div class="chat-status" role="status">${pending ? '正在回复…' : error || (!endpoint ? 'AI 服务尚未连接。' : '')}</div>
    <form class="ask-ai">
      <label class="chat-input"><textarea aria-label="输入消息" name="prompt" rows="3" required maxlength="2000" placeholder="输入消息" ${!endpoint || pending ? 'disabled' : ''}>${escape(draft)}</textarea></label>
      <div class="row">
        <button type="button" class="sub" data-go="clearAI" ${messages.length || pending || draft ? '' : 'disabled'}>新对话</button>
        <button class="pill" ${!endpoint || pending ? 'disabled' : ''}>发送</button>
      </div>
    </form>
  </section>`
}

export function updateAIDraft(value: string) {
  draft = value
}

export function clearAI() {
  pending?.abort()
  pending = null
  messages = []
  draft = ''
  error = ''
}

export async function askAI(prompt: string, repaint: (animateLatest: boolean) => void) {
  if (!endpoint || !prompt || pending) return
  const controller = new AbortController()
  const message: Message = { role: 'user', content: prompt }
  pending = controller
  error = ''
  messages.push(message)
  draft = ''
  let failure = '消息发送失败，可以重试。'
  let receivedReply = false
  const timeout = window.setTimeout(() => controller.abort(), 60000)
  repaint(true)
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: messages.slice(-7) }),
      signal: controller.signal,
    })
    if (pending !== controller) return
    if (res.status === 429) failure = '当前使用量已达上限，请稍后再试。'
    if (res.status === 503) failure = 'AI 服务暂不可用，请稍后再试。'
    if (!res.ok) throw new Error()
    const data = await res.json()
    if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error()
    if (pending !== controller) return
    messages.push({ role: 'assistant', content: data.reply.trim() })
    receivedReply = true
  } catch {
    if (pending !== controller) return
    messages.pop()
    draft = prompt
    error = failure
  } finally {
    window.clearTimeout(timeout)
    if (pending === controller) {
      pending = null
      repaint(receivedReply)
    }
  }
}
