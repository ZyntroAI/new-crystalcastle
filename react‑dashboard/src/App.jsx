<details>
<summary>🔄 Click here to view & copy the full content</summary>
```javascript
import { useState, useEffect } from 'react'
import apiService from './services/apiService'function App() {
const [systemStatus, setSystemStatus] = useState(null)

useEffect(() => {
apiService.getStatus().then(data => {
setSystemStatus(data)
})
}, [])

return (

    <div style={{ padding: '2rem', fontFamily: 'sans‑serif' }}>
<h1>⚛️ DOLA AI Dashboard</h1>
{systemStatus ? (
<div>
<p>App Name: {systemStatus.app_name}</p>
<p>System Status: {systemStatus.system_status}</p>
<p>Timestamp: {systemStatus.timestamp}</p>
</div>
) : (
<p>Loading system status...</p>
)}
</div>
)
}export default App

```
</details>
```
