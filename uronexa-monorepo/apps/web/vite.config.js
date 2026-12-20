import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    server: {
        // The chat helper runs on the Flask server, so the Gemini key stays there.
        proxy: { '/copilot': 'http://127.0.0.1:5000' },
    },
});
