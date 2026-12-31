// JSSpeccy reads keyCode before key, so UK Shift+2 otherwise becomes Caps Shift+2.
// Pace strokes against presented frames, including a release between equal letters.
export function sherlockKeyboard(host: HTMLElement) {
  const queue: KeyboardEventInit[] = []
  let held: KeyboardEventInit | undefined
  let delay = 0
  let released: string | undefined
  let sending = false
  let enterDown = false
  function send(type: string, stroke: KeyboardEventInit) {
    sending = true
    try {
      host.querySelector('[tabindex]')?.dispatchEvent(new KeyboardEvent(type, {...stroke, bubbles:true, cancelable:true}))
    } finally {
      sending = false
    }
  }
  function capture(event: KeyboardEvent) {
    if (sending || event.metaKey || event.altKey) return
    const key = event.key
    const quote = key === '"' || (event.ctrlKey && event.code === 'KeyP')
    if (!quote && key.length !== 1 &&
        !['Shift','Control','Enter','Backspace','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key)) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (key === 'Enter') enterDown = event.type === 'keydown'
    if (event.type !== 'keydown' || key === 'Shift' || key === 'Control') return
    if (event.repeat && (key !== 'Backspace' || queue.length)) return
    queue.push(quote ? {key:'"',keyCode:0} : {key,keyCode:event.keyCode})
  }
  function clear() {
    if (held) send('keyup',held)
    held = undefined
    enterDown = false
    queue.length = delay = 0
  }
  host.addEventListener('keydown',capture,true)
  host.addEventListener('keyup',capture,true)
  host.addEventListener('focusout',clear)
  window.addEventListener('blur',clear)
  return {
    frame() {
      if (delay && --delay) {
        // Leave five clear frames for repeated letters, including a second
        // press arriving during release. Different letters need only three.
        if (held || delay > 2 || !queue.length || queue[0].key?.toLowerCase() === released) return
      }
      if (held) {
        if (held.key === 'Enter' && enterDown && !queue.length) return
        send('keyup',held)
        released = held.key?.toLowerCase()
        delay = 5
        held = undefined
      } else if (queue.length) {
        held = queue.shift()!
        send('keydown',held)
        delay = 3
      }
    },
    dispose() {
      clear()
      host.removeEventListener('keydown',capture,true)
      host.removeEventListener('keyup',capture,true)
      host.removeEventListener('focusout',clear)
      window.removeEventListener('blur',clear)
    }
  }
}
