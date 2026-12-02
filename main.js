const { app, BrowserWindow, Menu, ipcMain, shell } = require('electron');
const path = require('path');

app.setAppUserModelId('com.local.warframe-tools'); // Windows 通知需要

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1040,
    height: 780,
    minWidth: 420,
    minHeight: 560,
    backgroundColor: '#0e1117',
    title: 'Warframe 工具',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      backgroundThrottling: false, // 最小化後倒數與提醒仍要準時
      autoplayPolicy: 'no-user-gesture-required', // 提醒音效不需先點擊
    },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'web', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
  win.on('closed', () => { win = null; });
}

app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());

ipcMain.on('wf:flash', () => {
  if (win && !win.isFocused()) win.flashFrame(true);
});
