const { contextBridge, ipcRenderer } = require('electron');

// 提醒時讓工作列圖示閃爍
contextBridge.exposeInMainWorld('wfNative', {
  flash: () => ipcRenderer.send('wf:flash'),
  // 官方世界狀態（JSON 文字），由主程式代抓
  worldState: () => ipcRenderer.invoke('wf:worldstate'),
});
