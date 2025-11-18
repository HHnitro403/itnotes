/**
 * IPC Handlers
 * Handles inter-process communication between main and renderer
 */

import { IpcMain, dialog } from 'electron';
import * as fs from 'fs/promises';
import * as path from 'path';
import {
  IPCChannel,
  ParseDocumentRequest,
  GenerateDocumentRequest,
  ReadFileRequest,
  WriteFileRequest,
  SelectFileRequest,
  GetTemplateRequest,
  AutoCategorizeRequest,
  InputFormat,
  OutputFormat,
  ParserConfig,
  GeneratorConfig
} from '../shared/types';
import { ParserFactory } from '../shared/parsers';
import { GeneratorFactory } from '../shared/generators';
import { templateManager } from '../shared/templates';
import { categorizer } from '../shared/categorizer';
import { logger } from '../shared/utils';

export function setupIpcHandlers(ipcMain: IpcMain): void {
  /**
   * Parse document handler
   */
  ipcMain.handle(
    IPCChannel.PARSE_DOCUMENT,
    async (event, request: ParseDocumentRequest) => {
      try {
        logger.info('Parsing document', { format: request.config.inputFormat });

        const parser = ParserFactory.createParser(request.config);
        const result = await parser.parse(request.content);

        // Auto-categorize if successful
        if (result.success && result.document) {
          result.document = categorizer.categorizeDocument(result.document);
        }

        return { result };
      } catch (error) {
        logger.error('Parse document error', error);
        return {
          result: {
            success: false,
            errors: [{ message: String(error), severity: 'error' as const }]
          }
        };
      }
    }
  );

  /**
   * Generate document handler
   */
  ipcMain.handle(
    IPCChannel.GENERATE_DOCUMENT,
    async (event, request: GenerateDocumentRequest) => {
      try {
        logger.info('Generating document', { format: request.config.outputFormat });

        const generator = GeneratorFactory.createGenerator(request.config);
        const result = await generator.generate(request.document);

        // Save to file if path is provided and generation was successful
        if (result.success && result.outputBuffer && request.config.outputPath) {
          await fs.writeFile(request.config.outputPath, result.outputBuffer);
          logger.info('Document saved', { path: request.config.outputPath });
        }

        return { result };
      } catch (error) {
        logger.error('Generate document error', error);
        return {
          result: {
            success: false,
            format: request.config.outputFormat,
            errors: [String(error)]
          }
        };
      }
    }
  );

  /**
   * Select input file handler
   */
  ipcMain.handle(
    IPCChannel.SELECT_INPUT_FILE,
    async (event, request: SelectFileRequest) => {
      try {
        const result = await dialog.showOpenDialog({
          title: request.title,
          filters: request.filters || [
            { name: 'All Files', extensions: ['*'] },
            { name: 'Markdown', extensions: ['md', 'markdown'] },
            { name: 'Text Files', extensions: ['txt'] },
            { name: 'Code Files', extensions: ['js', 'ts', 'py', 'java', 'cpp', 'cs', 'ps1', 'sh'] }
          ],
          defaultPath: request.defaultPath,
          properties: ['openFile']
        });

        return {
          filePath: result.filePaths[0],
          canceled: result.canceled
        };
      } catch (error) {
        logger.error('Select input file error', error);
        return { canceled: true };
      }
    }
  );

  /**
   * Select output path handler
   */
  ipcMain.handle(
    IPCChannel.SELECT_OUTPUT_PATH,
    async (event, request: SelectFileRequest) => {
      try {
        const result = await dialog.showSaveDialog({
          title: request.title,
          filters: request.filters || [
            { name: 'PDF', extensions: ['pdf'] },
            { name: 'HTML', extensions: ['html'] },
            { name: 'Markdown', extensions: ['md'] }
          ],
          defaultPath: request.defaultPath
        });

        return {
          filePath: result.filePath,
          canceled: result.canceled
        };
      } catch (error) {
        logger.error('Select output path error', error);
        return { canceled: true };
      }
    }
  );

  /**
   * Read file handler
   */
  ipcMain.handle(
    IPCChannel.READ_FILE,
    async (event, request: ReadFileRequest) => {
      try {
        logger.info('Reading file', { path: request.filePath });

        const content = await fs.readFile(
          request.filePath,
          { encoding: request.encoding || 'utf-8' }
        );

        return { content };
      } catch (error) {
        logger.error('Read file error', error);
        return {
          content: '',
          error: String(error)
        };
      }
    }
  );

  /**
   * Write file handler
   */
  ipcMain.handle(
    IPCChannel.WRITE_FILE,
    async (event, request: WriteFileRequest) => {
      try {
        logger.info('Writing file', { path: request.filePath });

        await fs.writeFile(
          request.filePath,
          request.content,
          { encoding: request.encoding || 'utf-8' }
        );

        return { success: true };
      } catch (error) {
        logger.error('Write file error', error);
        return {
          success: false,
          error: String(error)
        };
      }
    }
  );

  /**
   * Get all templates handler
   */
  ipcMain.handle(IPCChannel.GET_TEMPLATES, async () => {
    try {
      const templates = templateManager.getAllTemplates();

      return {
        templates: templates.map(t => ({
          type: t.type,
          name: t.name,
          description: t.description
        }))
      };
    } catch (error) {
      logger.error('Get templates error', error);
      return { templates: [] };
    }
  });

  /**
   * Get specific template handler
   */
  ipcMain.handle(
    IPCChannel.GET_TEMPLATE,
    async (event, request: GetTemplateRequest) => {
      try {
        const template = templateManager.getTemplate(request.type);

        if (!template) {
          return { error: 'Template not found' };
        }

        return { template };
      } catch (error) {
        logger.error('Get template error', error);
        return { error: String(error) };
      }
    }
  );

  /**
   * Auto-categorize handler
   */
  ipcMain.handle(
    IPCChannel.AUTO_CATEGORIZE,
    async (event, request: AutoCategorizeRequest) => {
      try {
        const categories = categorizer.categorizeText(request.content);

        return { categories };
      } catch (error) {
        logger.error('Auto-categorize error', error);
        return { categories: [] };
      }
    }
  );

  logger.info('IPC handlers setup complete');
}
