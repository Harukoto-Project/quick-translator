import type { BrowserWindow } from 'electron'

export interface SpringOptions {
  dampingRatio: number
  response: number
}

const FRAME_MS = 1000 / 60
const SETTLE_DISTANCE_EPSILON = 0.5
const SETTLE_VELOCITY_EPSILON = 0.5

export class WindowHeightSpring {
  private readonly win: BrowserWindow
  private readonly stiffness: number
  private readonly damping: number
  private velocity = 0
  private targetHeight: number
  private timer: NodeJS.Timeout | null = null

  constructor(win: BrowserWindow, options: SpringOptions) {
    this.win = win
    const angularFrequency = (2 * Math.PI) / options.response
    this.stiffness = angularFrequency ** 2
    this.damping = 2 * options.dampingRatio * angularFrequency
    this.targetHeight = win.getBounds().height
  }

  animateTo(targetHeight: number, onSettle?: () => void): void {
    this.targetHeight = targetHeight
    if (!this.timer) this.loop(onSettle)
  }

  stop(): void {
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }

  private loop(onSettle?: () => void): void {
    const dt = FRAME_MS / 1000

    const step = (): void => {
      if (this.win.isDestroyed()) {
        this.stop()
        return
      }

      const bounds = this.win.getBounds()
      const current = bounds.height
      const displacement = current - this.targetHeight
      const acceleration = -this.stiffness * displacement - this.damping * this.velocity
      this.velocity += acceleration * dt
      const next = current + this.velocity * dt

      const settled =
        Math.abs(this.targetHeight - next) < SETTLE_DISTANCE_EPSILON &&
        Math.abs(this.velocity) < SETTLE_VELOCITY_EPSILON

      const height = settled ? this.targetHeight : Math.max(1, Math.round(next))
      this.win.setBounds({ ...bounds, height })

      if (settled) {
        this.velocity = 0
        this.stop()
        onSettle?.()
        return
      }

      this.timer = setTimeout(step, FRAME_MS)
    }

    step()
  }
}
