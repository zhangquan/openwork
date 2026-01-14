const fs = require('fs');
const path = require('path');

// Source proto file
const sourceProtoPath = path.join(__dirname, '../../../pyapi/lib/rpc.proto');

// Destination directories
const destDirs = [
  path.join(__dirname, '../src/lib/proto'),
  path.join(__dirname, '../public/proto')
];

// Create destination directories and copy files
destDirs.forEach(destDir => {
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }
  const destProtoPath = path.join(destDir, 'rpc.proto');
  fs.copyFileSync(sourceProtoPath, destProtoPath);
  console.log(`Proto file copied successfully to ${destDir}!`);
});