<details>
<summary>🔄 Click here to view & copy the full content</summary>
```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin‑react'export default defineConfig({
plugins: [react()],
server: {
port: 5173,
proxy: {
'/api': {
target: '[http://localhost:8000](http://localhost:8000)',
changeOrigin: true
}
}
}
})

```
</details>
```
