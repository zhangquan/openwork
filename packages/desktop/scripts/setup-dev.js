const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

// Paths
const desktopDir = path.join(__dirname, '..');
const backendDir = path.join(__dirname, '../../backend');

// Check if backend dependencies are installed
console.log('Checking backend dependencies...');
if (!fs.existsSync(path.join(backendDir, 'node_modules'))) {
  console.log('Installing backend dependencies...');
  try {
    execSync('npm install', { 
      cwd: backendDir, 
      stdio: 'inherit' 
    });
    console.log('Backend dependencies installed successfully');
  } catch (error) {
    console.error('Failed to install backend dependencies:', error);
    process.exit(1);
  }
} else {
  console.log('Backend dependencies already installed');
}

// Copy backend environment file
console.log('Copying backend environment file...');
try {
  execSync('node scripts/copy-backend-env.js', { 
    cwd: desktopDir, 
    stdio: 'inherit' 
  });
} catch (error) {
  console.error('Failed to copy backend environment file:', error);
  process.exit(1);
}

console.log('Development setup complete! You can now run "npm run dev" to start the development server.'); 