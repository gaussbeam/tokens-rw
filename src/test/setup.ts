// Global test setup for Vitest

// Mock console methods to reduce noise in test output
// Comment out if you need to see console output during debugging
global.console = {
  ...console,
  log: () => {}, // Silent
  warn: () => {}, // Silent
  error: console.error, // Keep errors visible
};

// Setup global test utilities if needed
export {};
