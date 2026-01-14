const fs = require('fs');
const path = require('path');

// Paths
const backendEnvPath = path.join(__dirname, '../../backend/.env');
const backendEnvExamplePath = path.join(__dirname, '../../backend/.env.example');
const desktopEnvPath = path.join(__dirname, '../.env');

// Check if backend .env exists, otherwise use .env.example
const sourceEnvPath = fs.existsSync(backendEnvPath) ? backendEnvPath : backendEnvExamplePath;

// Read the source .env file
try {
  const envContent = fs.readFileSync(sourceEnvPath, 'utf8');
  
  // Write to desktop .env file
  fs.writeFileSync(desktopEnvPath, envContent);
  
  console.log(`Successfully copied environment from ${sourceEnvPath} to ${desktopEnvPath}`);
} catch (error) {
  console.error('Error copying environment file:', error);
  process.exit(1);
} 