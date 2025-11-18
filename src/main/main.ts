/**
 * Electron Main Process
 * Entry point for the application
 */

import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { setupIpcHandlers } from './ipc-handlers';
import { logger } from '../shared/utils';

class Application {
  private mainWindow: BrowserWindow | null = null;

  constructor() {
    this.initializeApp();
  }

  /**
   * Initialize application
   */
  private initializeApp(): void {
    // Handle app ready
    app.whenReady().then(() => {
      logger.info('Application ready');
      this.createMainWindow();
      this.setupIpcHandlers();

      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
          this.createMainWindow();
        }
      });
    });

    // Handle window close
    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });

    // Handle errors
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception', error);
    });

    process.on('unhandledRejection', (reason) => {
      logger.error('Unhandled rejection', reason);
    });
  }

  /**
   * Create main application window
   */
  private createMainWindow(): void {
    logger.info('Creating main window');

    this.mainWindow = new BrowserWindow({
      width: 1200,
      height: 800,
      minWidth: 800,
      minHeight: 600,
      title: 'IT Notes Documentation Generator',
      backgroundColor: '#ffffff',
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false,
        preload: path.join(__dirname, '../renderer/preload.js')
      }
    });

    // Load the renderer
    const rendererPath = path.join(__dirname, '../renderer/index.html');
    this.mainWindow.loadFile(rendererPath);

    // Open DevTools in development
    if (process.env.NODE_ENV === 'development') {
      this.mainWindow.webContents.openDevTools();
    }

    // Handle window close
    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
    });

    logger.info('Main window created');
  }

  /**
   * Setup IPC handlers
   */
  private setupIpcHandlers(): void {
    logger.info('Setting up IPC handlers');
    setupIpcHandlers(ipcMain);
  }

  /**
   * Get main window
   */
  getMainWindow(): BrowserWindow | null {
    return this.mainWindow;
  }
}

// Create application instance
const application = new Application();

export { application };
