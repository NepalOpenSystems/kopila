// Vite resolves these entry points from the CMS app root. Only the admin
// module is bundled for browsers.
export function studioAI() {
  return {
    id: 'studio-ai',
    version: '0.1.0',
    format: 'native',
    entrypoint: '/ai/runtime.ts',
    adminEntry: '/ai/admin.tsx',
  };
}
