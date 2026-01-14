const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

// Paths
const desktopDir = path.join(__dirname, '..');
const backendDir = path.join(__dirname, '../../backend');

// Build backend
console.log('Building backend...');
try {
  execSync('npm run build', { 
    cwd: backendDir, 
    stdio: 'inherit' 
  });
  console.log('Backend built successfully');
} catch (error) {
  console.error('Failed to build backend:', error);
  process.exit(1);
}

// Build desktop app
console.log('Building desktop app...');
try {
  // Determine platform
  const platform = process.argv[2] || '';
  let buildCommand = 'npm run build';
  
  if (platform === 'win') {
    buildCommand = 'npm run build:win';
  } else if (platform === 'mac') {
    buildCommand = 'npm run build:mac';
  } else if (platform === 'linux') {
    buildCommand = 'npm run build:linux';
  }
  
  execSync(buildCommand, { 
    cwd: desktopDir, 
    stdio: 'inherit' 
  });
  console.log('Desktop app built successfully');
} catch (error) {
  console.error('Failed to build desktop app:', error);
  process.exit(1);
}

console.log('Packaging complete! Check the release directory for the packaged application.'); 