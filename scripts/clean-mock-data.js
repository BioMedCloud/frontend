const fs = require('fs');
const path = require('path');

const mockDataDir = path.join(__dirname, '..', 'dist', 'mock');

// Without `{ force: true }`, it will throw an error when the path does not exist
fs.rmSync(mockDataDir, { recursive: true });

console.log('Mock data in the dist folder was deleted.');
