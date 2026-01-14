import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { spawn, ChildProcess } from 'child_process';
import { setupIpcHandlers } from './ipc-handlers';

let mainWindow: BrowserWindow | null = null;
let backendProcess: ChildProcess | null = null;
let isDev = true
function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: !isDev,
    },
    show: false,
  });

  // Load the backend URL
  const startUrl = isDev
    ? 'http://localhost:3000' // Development server URL
    : 'http://localhost:3000'; // Production URL (could be a local server bundled with the app)

  mainWindow.loadURL(startUrl);

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    if (mainWindow) {
      mainWindow.show();
      
      // Open DevTools in development mode
      if (isDev) {
        mainWindow.webContents.openDevTools();
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function startBackendServer() {
  // Path to the backend directory
  const backendDir = path.join(__dirname, '..', '..', 'backend');
  
  // Start the backend server
  if (isDev) {
    // In development, we rely on the dev script in package.json
    console.log('Backend server should be started separately in development mode');
  } else {
    // In production, start the backend server
    backendProcess = spawn('npm', ['run', 'start'], {
      cwd: backendDir,
      stdio: 'inherit',
    });
    
    backendProcess.on('error', (err: Error) => {
      console.error('Failed to start backend server:', err);
    });
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
app.whenReady().then(() => {
  // Set up IPC handlers
  setupIpcHandlers();
  
  // Start backend and create window
  startBackendServer();
  createWindow();

  app.on('activate', () => {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed, except on macOS.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  // Kill the backend process when the app is about to quit
  if (backendProcess) {
    backendProcess.kill();
  }
});

// In this file you can include the rest of your app's specific main process code.
// You can also put them in separate files and require them here. 