# IT Notes Documentation Generator

A powerful desktop application that transforms messy IT notes, code snippets, and troubleshooting procedures into professional, well-organized technical documentation.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-ISC-green.svg)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)

## Features

### 🎯 Core Capabilities

- **Multiple Input Formats**: Parse Markdown, plain text, and code comments
- **Smart Categorization**: Automatically organize content into IT-relevant categories:
  - Networking
  - Hardware
  - Software Troubleshooting
  - Setup Procedures
  - Security
  - Database
  - Cloud
  - Scripting
- **Multiple Output Formats**: Generate professional documents in PDF, HTML, and Markdown
- **Template System**: Pre-built templates for common IT documentation needs:
  - IT Runbooks
  - Troubleshooting Guides
  - Knowledge Base Articles
  - Setup/Installation Guides
  - Incident Reports

### 💻 Technical Features

- **Syntax Highlighting**: Support for PowerShell, Bash, C#, Java, C++, Python, JavaScript, TypeScript, SQL, YAML, JSON, and XML
- **Code Block Detection**: Intelligently identifies and formats code snippets
- **Table Generation**: Converts tabular data into formatted tables
- **Table of Contents**: Automatically generated navigation
- **Professional Theming**: Multiple theme options for output documents
- **Page Numbering**: Optional page numbers for PDF output

## Tech Stack

- **Node.js** with **TypeScript** - Type-safe development
- **Electron** - Cross-platform desktop framework
- **marked** - Markdown parsing
- **pdf-lib** - PDF generation
- **highlight.js** - Syntax highlighting
- **Mermaid** - Diagram support (planned)

## Installation

### Prerequisites

- Node.js 18.x or higher
- npm 9.x or higher

### Setup

1. Clone the repository:
```bash
git clone https://github.com/HHnitro403/itnotes.git
cd itnotes
```

2. Install dependencies:
```bash
npm install
```

3. Build the application:
```bash
npm run build
```

4. Run the application:
```bash
npm start
```

## Development

### Project Structure

```
itnotes/
├── src/
│   ├── main/                  # Electron main process
│   │   ├── main.ts           # Application entry point
│   │   └── ipc-handlers.ts   # IPC communication handlers
│   ├── renderer/              # Electron renderer process
│   │   ├── index.html        # UI layout
│   │   ├── renderer.ts       # UI logic
│   │   └── styles/           # CSS stylesheets
│   └── shared/                # Shared code between processes
│       ├── types/            # TypeScript type definitions
│       ├── parsers/          # Input format parsers
│       ├── generators/       # Output format generators
│       ├── categorizer/      # Content categorization
│       ├── templates/        # Document templates
│       └── utils/            # Utility functions
├── dist/                      # Compiled TypeScript output
├── release/                   # Packaged application builds
└── package.json              # Project configuration
```

### Available Scripts

```bash
# Development
npm run build          # Build TypeScript files
npm run dev           # Build and run in development mode
npm start             # Run the application

# Watch mode (auto-rebuild on changes)
npm run watch         # Watch all TypeScript files
npm run watch:main    # Watch main process only
npm run watch:renderer # Watch renderer process only

# Build specific components
npm run build:main     # Build main process
npm run build:renderer # Build renderer process

# Package application
npm run package        # Package for current platform
npm run package:win    # Package for Windows
npm run package:mac    # Package for macOS
npm run package:linux  # Package for Linux
```

### Development Workflow

1. **Start watch mode** in one terminal:
```bash
npm run watch
```

2. **Run the application** in another terminal:
```bash
npm start
```

Changes to TypeScript files will be automatically recompiled. Restart the application to see changes.

## Usage

### Basic Workflow

1. **Input**: Paste or load your IT notes, code snippets, or documentation
2. **Configure**: Select input format, output template, and formatting options
3. **Parse**: Click "Parse Document" to analyze and structure your content
4. **Preview**: Review the parsed document structure
5. **Generate**: Click "Generate Document" to create your formatted output

### Input Formats

#### Markdown
```markdown
# Network Troubleshooting

## Cannot Ping Gateway

### Symptoms
- No network connectivity
- Cannot reach gateway

### Solution
Check the network configuration:

\`\`\`bash
ip addr show
ping 192.168.1.1
\`\`\`
```

#### Plain Text
```
NETWORK TROUBLESHOOTING GUIDE
=============================

Problem: Cannot ping gateway

Symptoms:
- No network connectivity
- Cannot reach gateway

Solution:
  ip addr show
  ping 192.168.1.1
```

#### Code Comments
```bash
#!/bin/bash
# Network Diagnostics Script
# Purpose: Check network connectivity

# Check network interface
ip addr show

# Test gateway connectivity
ping -c 4 192.168.1.1
```

### Templates

#### IT Runbook
Perfect for operational procedures and SOPs. Includes sections for:
- Overview
- Prerequisites
- Normal Operations
- Monitoring
- Common Issues
- Emergency Procedures
- Escalation
- References

#### Troubleshooting Guide
Step-by-step problem resolution. Includes:
- Problem Description
- Symptoms
- Root Cause Analysis
- Diagnostic Steps
- Solution
- Verification
- Prevention
- Related Issues

#### Knowledge Base Article
General documentation with:
- Summary
- Details
- Examples
- Best Practices
- Common Pitfalls
- Additional Resources

#### Setup/Installation Guide
Installation procedures with:
- Introduction
- System Requirements
- Prerequisites
- Installation Steps
- Configuration
- Verification
- Troubleshooting
- Next Steps

## Architecture

### Main Process (Node.js)
- Manages application lifecycle
- Handles file system operations
- Processes document parsing and generation
- Manages IPC communication

### Renderer Process (Chromium)
- Displays user interface
- Handles user interactions
- Communicates with main process via IPC

### Shared Modules
- **Parsers**: Convert input formats to document structure
- **Generators**: Create output formats from document structure
- **Categorizer**: Intelligently categorize IT content
- **Templates**: Provide structured document templates

## Configuration

### Document Settings

All generated documents can be customized with:

- **Table of Contents**: Auto-generated navigation
- **Page Numbers**: Optional page numbering (PDF)
- **Syntax Highlighting**: Code block syntax highlighting
- **Line Numbers**: Optional line numbers in code blocks
- **Theme**: Professional, Light, or Dark
- **Font Size**: Customizable font size
- **Font Family**: Customizable font family

## Examples

### Example 1: Troubleshooting Guide

**Input (Markdown)**:
```markdown
# SSH Connection Timeout

## Problem
Unable to connect to remote server via SSH

## Symptoms
- Connection timeout after 60 seconds
- Error: "ssh: connect to host X.X.X.X port 22: Connection timed out"

## Solution
1. Check network connectivity
2. Verify SSH service is running
3. Check firewall rules

\`\`\`bash
# Test connectivity
ping server.example.com

# Check SSH service
systemctl status sshd

# Test SSH port
telnet server.example.com 22
\`\`\`
```

**Output**: Professional PDF or HTML document with proper formatting, syntax highlighting, and categorization.

### Example 2: Setup Guide

**Input (Plain Text)**:
```
Installing Docker on Ubuntu 22.04

Prerequisites:
- Ubuntu 22.04 LTS
- sudo access
- Internet connection

Installation:
  sudo apt update
  sudo apt install docker.io
  sudo systemctl start docker
  sudo systemctl enable docker

Verification:
  docker --version
  sudo docker run hello-world
```

**Output**: Structured installation guide with clearly defined sections and formatted code blocks.

## Troubleshooting

### Build Issues

**Problem**: TypeScript compilation errors

**Solution**:
```bash
# Clean build
rm -rf dist/
npm run build
```

### Runtime Issues

**Problem**: Application won't start

**Solution**:
```bash
# Check logs
npm start 2>&1 | tee app.log

# Rebuild
npm run build
npm start
```

### Module Not Found Errors

**Solution**:
```bash
# Reinstall dependencies
rm -rf node_modules/
npm install
npm run build
```

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

ISC License - see LICENSE file for details

## Author

Felipe

## Acknowledgments

- Built with Electron and TypeScript
- Uses marked for Markdown parsing
- Uses pdf-lib for PDF generation
- Uses highlight.js for syntax highlighting

## Roadmap

### Planned Features

- [ ] Mermaid diagram rendering in output
- [ ] Custom template creation
- [ ] Batch processing multiple files
- [ ] Cloud storage integration
- [ ] Collaborative editing
- [ ] Version control integration
- [ ] Custom categorization rules
- [ ] Export to DocX format
- [ ] Dark mode UI
- [ ] Plugin system

## Support

For issues, questions, or suggestions:
- Open an issue on GitHub
- Check existing documentation
- Review troubleshooting section

---

**IT Notes Documentation Generator** - Transform your IT notes into professional documentation with ease.
