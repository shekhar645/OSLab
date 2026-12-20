export async function post(path, body) {
  const response = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  if (!response.ok) {
    throw new Error((await response.text()) || 'Request failed. Check the C++ server.')
  }
  return response.json()
}

export function parseSequence(text, max = 10000) {
  const tokens = text.trim().split(/[\s,]+/).filter(Boolean)
  if (!tokens.length || tokens.length > 200) throw new Error('Enter 1 to 200 values.')
  if (tokens.some(t => !/^\d+$/.test(t) || Number(t) > max)) {
    throw new Error('Use whole numbers between 0 and ' + max + '.')
  }
  return tokens.map(Number)
}
