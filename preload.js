const { contextBridge, ipcRenderer } = require('electron');

// 提醒時讓工作列圖示閃爍
contextBridge.exposeInMainWorld('wfNative', {
  flash: () => ipcRenderer.send('wf:flash'),
});
