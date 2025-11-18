/**
 * Renderer Process
 * Handles UI interactions and IPC communication
 */

import { ipcRenderer } from 'electron';
import {
  IPCChannel,
  ParseDocumentRequest,
  GenerateDocumentRequest,
  Document,
  InputFormat,
  OutputFormat,
  TemplateType,
  ParserConfig,
  GeneratorConfig,
  DocumentSettings
} from '../shared/types';

class RendererApp {
  private currentDocument: Document | null = null;

  // UI Elements
  private inputText!: HTMLTextAreaElement;
  private inputFormatSelect!: HTMLSelectElement;
  private templateSelect!: HTMLSelectElement;
  private outputFormatSelect!: HTMLSelectElement;
  private themeSelect!: HTMLSelectElement;
  private tocCheckbox!: HTMLInputElement;
  private pageNumbersCheckbox!: HTMLInputElement;
  private syntaxHighlightCheckbox!: HTMLInputElement;
  private parseBtn!: HTMLButtonElement;
  private generateBtn!: HTMLButtonElement;
  private loadFileBtn!: HTMLButtonElement;
  private statusMessage!: HTMLDivElement;
  private progressBar!: HTMLDivElement;
  private previewSection!: HTMLElement;
  private previewContent!: HTMLDivElement;
  private closePreviewBtn!: HTMLButtonElement;

  constructor() {
    this.initializeElements();
    this.attachEventListeners();
  }

  /**
   * Initialize UI elements
   */
  private initializeElements(): void {
    this.inputText = document.getElementById('inputText') as HTMLTextAreaElement;
    this.inputFormatSelect = document.getElementById('inputFormatSelect') as HTMLSelectElement;
    this.templateSelect = document.getElementById('templateSelect') as HTMLSelectElement;
    this.outputFormatSelect = document.getElementById('outputFormatSelect') as HTMLSelectElement;
    this.themeSelect = document.getElementById('themeSelect') as HTMLSelectElement;
    this.tocCheckbox = document.getElementById('tocCheckbox') as HTMLInputElement;
    this.pageNumbersCheckbox = document.getElementById('pageNumbersCheckbox') as HTMLInputElement;
    this.syntaxHighlightCheckbox = document.getElementById('syntaxHighlightCheckbox') as HTMLInputElement;
    this.parseBtn = document.getElementById('parseBtn') as HTMLButtonElement;
    this.generateBtn = document.getElementById('generateBtn') as HTMLButtonElement;
    this.loadFileBtn = document.getElementById('loadFileBtn') as HTMLButtonElement;
    this.statusMessage = document.getElementById('statusMessage') as HTMLDivElement;
    this.progressBar = document.getElementById('progressBar') as HTMLDivElement;
    this.previewSection = document.querySelector('.preview-section') as HTMLElement;
    this.previewContent = document.getElementById('previewContent') as HTMLDivElement;
    this.closePreviewBtn = document.getElementById('closePreviewBtn') as HTMLButtonElement;
  }

  /**
   * Attach event listeners
   */
  private attachEventListeners(): void {
    this.loadFileBtn.addEventListener('click', () => this.handleLoadFile());
    this.parseBtn.addEventListener('click', () => this.handleParse());
    this.generateBtn.addEventListener('click', () => this.handleGenerate());
    this.closePreviewBtn.addEventListener('click', () => this.hidePreview());
  }

  /**
   * Handle load file button
   */
  private async handleLoadFile(): Promise<void> {
    try {
      const result = await ipcRenderer.invoke(IPCChannel.SELECT_INPUT_FILE, {
        title: 'Select Input File'
      });

      if (result.canceled || !result.filePath) {
        return;
      }

      this.showStatus('Loading file...', 'info');
      this.showProgress();

      const fileResult = await ipcRenderer.invoke(IPCChannel.READ_FILE, {
        filePath: result.filePath
      });

      if (fileResult.error) {
        this.showStatus(`Error loading file: ${fileResult.error}`, 'error');
        return;
      }

      this.inputText.value = fileResult.content;
      this.showStatus('File loaded successfully', 'success');
    } catch (error) {
      this.showStatus(`Error: ${error}`, 'error');
    } finally {
      this.hideProgress();
    }
  }

  /**
   * Handle parse button
   */
  private async handleParse(): Promise<void> {
    const content = this.inputText.value.trim();

    if (!content) {
      this.showStatus('Please enter or load some content first', 'warning');
      return;
    }

    try {
      this.showStatus('Parsing document...', 'info');
      this.showProgress();
      this.parseBtn.disabled = true;

      const config: ParserConfig = {
        inputFormat: this.inputFormatSelect.value as InputFormat,
        autoDetectLanguage: true,
        extractDiagrams: true,
        preserveFormatting: true
      };

      const request: ParseDocumentRequest = {
        content,
        config
      };

      const response = await ipcRenderer.invoke(IPCChannel.PARSE_DOCUMENT, request);

      if (!response.result.success) {
        const errors = response.result.errors?.map((e: any) => e.message).join(', ') || 'Unknown error';
        this.showStatus(`Parse error: ${errors}`, 'error');
        return;
      }

      this.currentDocument = response.result.document!;

      // Show success message with stats
      const sectionCount = this.currentDocument!.sections.length;
      const contentBlockCount = this.currentDocument!.sections.reduce(
        (sum, s) => sum + s.content.length,
        0
      );

      this.showStatus(
        `Document parsed successfully! ${sectionCount} sections, ${contentBlockCount} content blocks`,
        'success'
      );

      // Enable generate button
      this.generateBtn.disabled = false;

      // Show preview
      this.showPreview();
    } catch (error) {
      this.showStatus(`Error: ${error}`, 'error');
    } finally {
      this.hideProgress();
      this.parseBtn.disabled = false;
    }
  }

  /**
   * Handle generate button
   */
  private async handleGenerate(): Promise<void> {
    if (!this.currentDocument) {
      this.showStatus('Please parse a document first', 'warning');
      return;
    }

    try {
      // Select output path
      const outputFormat = this.outputFormatSelect.value as OutputFormat;
      const extension = this.getFileExtension(outputFormat);

      const pathResult = await ipcRenderer.invoke(IPCChannel.SELECT_OUTPUT_PATH, {
        title: 'Save Generated Document',
        filters: [
          { name: this.getFormatName(outputFormat), extensions: [extension.replace('.', '')] }
        ],
        defaultPath: `document${extension}`
      });

      if (pathResult.canceled || !pathResult.filePath) {
        return;
      }

      this.showStatus('Generating document...', 'info');
      this.showProgress();
      this.generateBtn.disabled = true;

      const settings: DocumentSettings = {
        includeTableOfContents: this.tocCheckbox.checked,
        includePageNumbers: this.pageNumbersCheckbox.checked,
        syntaxHighlighting: this.syntaxHighlightCheckbox.checked,
        codeLineNumbers: true,
        theme: this.themeSelect.value as any,
        fontSize: 12,
        fontFamily: 'Arial'
      };

      const config: GeneratorConfig = {
        outputFormat,
        template: this.templateSelect.value as TemplateType,
        settings,
        outputPath: pathResult.filePath
      };

      const request: GenerateDocumentRequest = {
        document: this.currentDocument,
        config
      };

      const response = await ipcRenderer.invoke(IPCChannel.GENERATE_DOCUMENT, request);

      if (!response.result.success) {
        const errors = response.result.errors?.join(', ') || 'Unknown error';
        this.showStatus(`Generation error: ${errors}`, 'error');
        return;
      }

      const metadata = response.result.metadata;
      const fileSize = metadata?.fileSize ? this.formatFileSize(metadata.fileSize) : '';
      const pageCount = metadata?.pageCount ? `, ${metadata.pageCount} pages` : '';

      this.showStatus(
        `Document generated successfully! Saved to ${pathResult.filePath} (${fileSize}${pageCount})`,
        'success'
      );
    } catch (error) {
      this.showStatus(`Error: ${error}`, 'error');
    } finally {
      this.hideProgress();
      this.generateBtn.disabled = false;
    }
  }

  /**
   * Show preview of parsed document
   */
  private showPreview(): void {
    if (!this.currentDocument) return;

    let html = `<h1>${this.escapeHtml(this.currentDocument.title)}</h1>`;

    if (this.currentDocument.description) {
      html += `<p><em>${this.escapeHtml(this.currentDocument.description)}</em></p>`;
    }

    for (const section of this.currentDocument.sections) {
      html += `<h2>${this.escapeHtml(section.title)}</h2>`;

      for (const block of section.content) {
        switch (block.type) {
          case 'text':
            html += `<p>${this.escapeHtml(block.content)}</p>`;
            break;

          case 'heading':
            const level = Math.min(block.level + 2, 6);
            html += `<h${level}>${this.escapeHtml(block.content)}</h${level}>`;
            break;

          case 'code':
            html += `<pre><code>${this.escapeHtml(block.codeBlock.code)}</code></pre>`;
            break;

          case 'list':
            const tag = block.ordered ? 'ol' : 'ul';
            html += `<${tag}>`;
            for (const item of block.items) {
              html += `<li>${this.escapeHtml(item)}</li>`;
            }
            html += `</${tag}>`;
            break;

          case 'table':
            html += '<table border="1" style="border-collapse: collapse; width: 100%; margin: 10px 0;">';
            html += '<thead><tr>';
            for (const header of block.headers) {
              html += `<th style="padding: 8px; background: #f0f0f0;">${this.escapeHtml(header)}</th>`;
            }
            html += '</tr></thead><tbody>';
            for (const row of block.rows) {
              html += '<tr>';
              for (const cell of row) {
                html += `<td style="padding: 8px; border: 1px solid #ddd;">${this.escapeHtml(cell)}</td>`;
              }
              html += '</tr>';
            }
            html += '</tbody></table>';
            break;
        }
      }
    }

    this.previewContent.innerHTML = html;
    this.previewSection.style.display = 'block';
  }

  /**
   * Hide preview
   */
  private hidePreview(): void {
    this.previewSection.style.display = 'none';
  }

  /**
   * Show status message
   */
  private showStatus(message: string, type: 'info' | 'success' | 'error' | 'warning'): void {
    this.statusMessage.textContent = message;
    this.statusMessage.className = `status-message ${type}`;
  }

  /**
   * Show progress bar
   */
  private showProgress(): void {
    this.progressBar.style.display = 'block';
  }

  /**
   * Hide progress bar
   */
  private hideProgress(): void {
    this.progressBar.style.display = 'none';
  }

  /**
   * Get file extension for output format
   */
  private getFileExtension(format: OutputFormat): string {
    switch (format) {
      case OutputFormat.PDF:
        return '.pdf';
      case OutputFormat.HTML:
        return '.html';
      case OutputFormat.MARKDOWN:
        return '.md';
      default:
        return '.txt';
    }
  }

  /**
   * Get format name
   */
  private getFormatName(format: OutputFormat): string {
    switch (format) {
      case OutputFormat.PDF:
        return 'PDF Document';
      case OutputFormat.HTML:
        return 'HTML Document';
      case OutputFormat.MARKDOWN:
        return 'Markdown Document';
      default:
        return 'Document';
    }
  }

  /**
   * Format file size
   */
  private formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  /**
   * Escape HTML
   */
  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new RendererApp();
});
