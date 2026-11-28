// The renderer is a self-contained UI and needs no Node or Electron APIs,
// so nothing is exposed here. If IPC is ever needed, add it via
// `contextBridge.exposeInMainWorld` with a narrow, explicit API.
export {}
