import { ipcMain, dialog, app, IpcMainInvokeEvent } from 'electron';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Set up IPC handlers for communication between main and renderer processes
 */
export function setupIpcHandlers() {
  // Handle file open dialog
  ipcMain.handle('dialog:openFile', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ['openFile'],
    });
    if (canceled) {
      return null;
    } else {
      return filePaths[0];
    }
  });

  // Handle file save dialog
  ipcMain.handle('dialog:saveFile', async (_event: IpcMainInvokeEvent, content: string) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
      defaultPath: 'export.json',
      filters: [
        { name: 'JSON', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    if (!canceled && filePath) {
      fs.writeFileSync(filePath, content);
      return filePath;
    }
    return null;
  });

  // Get app version
  ipcMain.handle('app:getVersion', () => {
    return app.getVersion();
  });

  // Get app path
  ipcMain.handle('app:getPath', (_event: IpcMainInvokeEvent, name: string) => {
    return app.getPath(name as any);
  });
} 