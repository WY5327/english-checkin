type Point = { x: number; y: number }

export function createAssistantDrag() {
  let position: Point | undefined

  function place(element: HTMLElement, point = position) {
    if (!point || !element.getClientRects().length) return
    const { width, height } = element.getBoundingClientRect()
    const inset = 8
    const x = Math.max(inset, Math.min(point.x, window.innerWidth - width - inset))
    const y = Math.max(inset, Math.min(point.y, window.innerHeight - height - inset))
    element.style.inset = `${y}px auto auto ${x}px`
    position = { x, y }
  }

  function attach(element: HTMLElement, handle: HTMLElement) {
    let pointer: { id: number; start: Point; origin: Point } | undefined
    let dragged = false

    handle.onpointerdown = (event) => {
      if (pointer || !event.isPrimary || event.button !== 0) return
      if (element !== handle && (event.target as Element).closest('button')) return
      const { x, y } = element.getBoundingClientRect()
      pointer = { id: event.pointerId, start: { x: event.clientX, y: event.clientY }, origin: { x, y } }
      dragged = false
      if (event.pointerType === 'mouse') handle.setPointerCapture(event.pointerId)
    }
    handle.onpointermove = (event) => {
      if (!pointer || event.pointerId !== pointer.id) return
      const dx = event.clientX - pointer.start.x
      const dy = event.clientY - pointer.start.y
      if (!dragged && Math.hypot(dx, dy) < 6) return
      dragged = true
      handle.classList.add('dragging')
      place(element, { x: pointer.origin.x + dx, y: pointer.origin.y + dy })
    }
    function release(event: PointerEvent) {
      if (!pointer || event.pointerId !== pointer.id) return
      pointer = undefined
      handle.classList.remove('dragging')
    }
    handle.onpointerup = (event) => {
      const tap = element === handle && event.pointerType === 'touch' &&
        pointer?.id === event.pointerId && !dragged
      release(event)
      if (tap) {
        // A tap on the draggable button must work even when touch input generates no click.
        dragged = true
        handle.click()
      }
    }
    handle.onpointercancel = release
    handle.onlostpointercapture = release
    if (element === handle) {
      handle.onclick = (event) => {
        if (dragged && event.detail !== 0) {
          event.preventDefault()
          event.stopPropagation()
        }
      }
    }
    place(element)
  }

  return { attach, place }
}
