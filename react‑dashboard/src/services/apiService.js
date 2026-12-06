```
<details>
<summary>🔄 Click here to view & copy the full content</summary>
```javascript
const API_BASE = '/api/v1'

async function getStatus() {
  const res = await fetch(`${API_BASE}/status`)
  if (!res.ok) throw new Error('Failed to fetch status')
  return res.json()
}

export default { getStatus }
```

</details>
