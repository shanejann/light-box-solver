// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Everything the main process touches from Electron is replaced with recording fakes, so these
// tests check how the window is configured (in particular its security settings) without
// launching Electron.
const electron = vi.hoisted(() => {
  const created: FakeBrowserWindow[] = []
  const appHandlers: Record<string, (...args: unknown[]) => void> = {}
  const state = { windowCount: 0, dev: false }

  interface WindowOptions {
    webPreferences: { sandbox?: boolean; contextIsolation?: boolean; nodeIntegration?: boolean }
  }

  class FakeBrowserWindow {
    static getAllWindows = (): unknown[] => Array(state.windowCount).fill({})
    webContents = { setWindowOpenHandler: vi.fn() }
    on = vi.fn()
    show = vi.fn()
    loadURL = vi.fn()
    loadFile = vi.fn()
    constructor(public options: WindowOptions) {
      created.push(this)
    }
  }

  return {
    created,
    appHandlers,
    state,
    FakeBrowserWindow,
    app: {
      whenReady: (): Promise<void> => Promise.resolve(),
      on: vi.fn((event: string, handler: (...args: unknown[]) => void) => {
        appHandlers[event] = handler
      }),
      quit: vi.fn()
    },
    electronApp: { setAppUserModelId: vi.fn() },
    optimizer: { watchWindowShortcuts: vi.fn() }
  }
})

vi.mock('electron', () => ({ app: electron.app, BrowserWindow: electron.FakeBrowserWindow }))
vi.mock('@electron-toolkit/utils', () => ({
  electronApp: electron.electronApp,
  optimizer: electron.optimizer,
  is: {
    get dev() {
      return electron.state.dev
    }
  }
}))
vi.mock('../../resources/icon.png?asset', () => ({ default: 'icon.png' }))

async function launch(): Promise<void> {
  await import('./index')
  await Promise.resolve() // let the whenReady().then(...) callback run
}

const lastWindow = (): (typeof electron.created)[number] => electron.created.at(-1)!

describe('main process', () => {
  beforeEach(() => {
    vi.resetModules()
    electron.created.length = 0
    electron.state.windowCount = 0
    electron.state.dev = false
    vi.clearAllMocks()
    vi.stubEnv('ELECTRON_RENDERER_URL', undefined)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('creates a single window on startup', async () => {
    await launch()
    expect(electron.created).toHaveLength(1)
  })

  it('locks down the renderer: sandboxed, isolated, no Node integration', async () => {
    await launch()
    const { webPreferences } = lastWindow().options
    expect(webPreferences.sandbox).toBe(true)
    expect(webPreferences.contextIsolation).toBe(true)
    expect(webPreferences.nodeIntegration).toBe(false)
  })

  it('denies every attempt to open a new window', async () => {
    await launch()
    const handler = lastWindow().webContents.setWindowOpenHandler.mock.calls[0][0]
    expect(handler({ url: 'https://example.com' })).toEqual({ action: 'deny' })
  })

  it('shows the window only once it is ready', async () => {
    await launch()
    const window = lastWindow()
    expect(window.show).not.toHaveBeenCalled()

    const readyToShow = window.on.mock.calls.find(([event]) => event === 'ready-to-show')!
    readyToShow[1]()
    expect(window.show).toHaveBeenCalledOnce()
  })

  it('loads the bundled renderer in production', async () => {
    await launch()
    const window = lastWindow()
    expect(window.loadFile).toHaveBeenCalledWith(expect.stringMatching(/renderer[\\/]index\.html$/))
    expect(window.loadURL).not.toHaveBeenCalled()
  })

  it('loads the dev server URL in development', async () => {
    electron.state.dev = true
    vi.stubEnv('ELECTRON_RENDERER_URL', 'http://localhost:5173')
    await launch()
    const window = lastWindow()
    expect(window.loadURL).toHaveBeenCalledWith('http://localhost:5173')
    expect(window.loadFile).not.toHaveBeenCalled()
  })

  it('sets the Windows app user model id', async () => {
    await launch()
    expect(electron.electronApp.setAppUserModelId).toHaveBeenCalledWith('com.lightboxsolver.app')
  })

  it('registers window shortcuts for every new window', async () => {
    await launch()
    const newWindow = {}
    electron.appHandlers['browser-window-created']({}, newWindow)
    expect(electron.optimizer.watchWindowShortcuts).toHaveBeenCalledWith(newWindow)
  })

  it('re-creates the window on activate only when none are open', async () => {
    await launch()

    electron.state.windowCount = 1
    electron.appHandlers['activate']()
    expect(electron.created).toHaveLength(1)

    electron.state.windowCount = 0
    electron.appHandlers['activate']()
    expect(electron.created).toHaveLength(2)
  })

  describe('when all windows are closed', () => {
    const setPlatform = (platform: string): void => {
      vi.stubGlobal('process', Object.create(process, { platform: { value: platform } }))
    }

    it('quits on Windows and Linux', async () => {
      setPlatform('win32')
      await launch()
      electron.appHandlers['window-all-closed']()
      expect(electron.app.quit).toHaveBeenCalledOnce()
    })

    it('stays running on macOS', async () => {
      setPlatform('darwin')
      await launch()
      electron.appHandlers['window-all-closed']()
      expect(electron.app.quit).not.toHaveBeenCalled()
    })
  })
})
