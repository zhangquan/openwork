# KG Desktop Application

This is an Electron-based desktop application for KG that uses the UI from the backend package.

## Prerequisites

- Node.js (v16 or higher)
- npm (v7 or higher)

## Development

To start the development environment:

```bash
# Install dependencies
npm install

# Setup development environment (installs backend dependencies and copies environment files)
npm run setup

# Start the development server
npm run dev
```

This will:
1. Start the backend Next.js server on port 3000
2. Start the Electron application that loads the UI from the backend

## Building

To build the application for production:

```bash
# Build for current platform
npm run build

# Build for specific platforms
npm run build:win    # Windows
npm run build:mac    # macOS
npm run build:linux  # Linux
```

The built application will be available in the `release` directory.

## Packaging

To package the application for distribution (builds both backend and desktop app):

```bash
# Package for current platform
npm run package

# Package for specific platforms
npm run package:win    # Windows
npm run package:mac    # macOS
npm run package:linux  # Linux
```

## Project Structure

- `src/main.ts` - Main Electron process
- `src/preload.ts` - Preload script for the renderer process
- `src/ipc-handlers.ts` - IPC handlers for communication between processes
- `scripts/` - Helper scripts for development and building
- `dist/` - Compiled TypeScript files
- `release/` - Built application packages

## Notes

- The application uses the Next.js UI from the backend package
- In development mode, the backend server needs to be running
- In production mode, the application will start the backend server automatically 