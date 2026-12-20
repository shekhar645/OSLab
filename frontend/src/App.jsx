import { useState } from 'react'

function App() {
  const [processes, setProcesses] = useState([
    { arrival: 0, burst: 5 },
    { arrival: 1, burst: 3 },
    { arrival: 2, burst: 2 }
  ])

  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const colors = [
    '#2563eb', '#059669', '#9333ea',
    '#ea580c', '#0891b2', '#db2777'
  ]

  function updateProcess(index, field, value) {
    setProcesses(old => old.map((p, i) =>
      i === index ? { ...p, [field]: value } : p
    ))
    setResult(null)
  }

  function addProcess() {
    setProcesses([...processes, {
      arrival: 0, burst: 1
    }])
    setResult(null)
  }

  function removeProcess(index) {
    setProcesses(processes.filter((_, i) => i !== index))
    setResult(null)
  }

  async function calculate(event) {
    event.preventDefault()
    setError('')
    setResult(null)
    setLoading(true)

    try {
      const response = await fetch('/api/fcfs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          processes: processes.map(p => ({
            arrival: Number(p.arrival),
            burst: Number(p.burst)
          }))
        })
      })

      if (!response.ok) {
        throw new Error(await response.text())
      }

      setResult(await response.json())

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Prepare Gantt chart, including CPU idle periods.
  const timeline = []
  let time = 0

  if (result) {
    result.processes.forEach(p => {
      if (p.start > time) {
        timeline.push({
          label: 'Idle',
          start: time,
          end: p.start,
          color: '#64748b'
        })
      }

      timeline.push({
        label: 'P' + p.id,
        start: p.start,
        end: p.completion,
        color: colors[(p.id - 1) % colors.length]
      })

      time = p.completion
    })
  }

  return (
    <main>
      <header>
        <h1>CPU Scheduling Simulator</h1>
        <p>FCFS — First Come, First Served</p>
      </header>

      <form className="panel" onSubmit={calculate}>
        <fieldset disabled={loading}>
          <h2>Process Configuration</h2>

          <table>
            <thead>
              <tr>
                <th>Process</th>
                <th>Arrival Time</th>
                <th>Burst Time</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {processes.map((p, i) => (
                <tr key={i}>
                  <td>P{i + 1}</td>

                  <td>
                    <input type="number"
                      min="0" max="1000" required
                      aria-label={`P${i + 1} arrival time`}
                      value={p.arrival}
                      onChange={e => updateProcess(
                        i, 'arrival', e.target.value
                      )}
                    />
                  </td>

                  <td>
                    <input type="number"
                      min="1" max="100" required
                      aria-label={`P${i + 1} burst time`}
                      value={p.burst}
                      onChange={e => updateProcess(
                        i, 'burst', e.target.value
                      )}
                    />
                  </td>

                  <td>
                    <button type="button"
                      className="remove"
                      disabled={processes.length === 1}
                      onClick={() => removeProcess(i)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="actions">
            <button type="button"
              disabled={processes.length >= 20}
              onClick={addProcess}>
              + Add Process
            </button>

            <button type="submit" className="run">
              {loading ? 'Running...' : 'Run Simulation'}
            </button>
          </div>
        </fieldset>
      </form>

      {error && <p className="error">{error}</p>}

      {result && (
        <section className="panel">
          <h2>Simulation Results</h2>

          <div className="metrics">
            <div className="metric">
              <p>Average Waiting Time</p>
              <h2>{result.averageWaiting.toFixed(2)}</h2>
            </div>

            <div className="metric">
              <p>Average Turnaround Time</p>
              <h2>{result.averageTurnaround.toFixed(2)}</h2>
            </div>
          </div>

          <h2>Gantt Chart</h2>

          <div className="timeline-scroll">
            <div className="timeline"
              style={{ width: Math.max(500, time * 40) }}>

              {timeline.map((s, i) => (
                <div key={i} className="segment"
                  style={{
                    flex: s.end - s.start,
                    background: s.color
                  }}
                  title={`${s.label}: ${s.start}–${s.end}`}>

                  <strong>{s.label}</strong>
                  <small>{s.start}–{s.end}</small>
                </div>
              ))}
            </div>
          </div>

          <div className="timeline-scroll">
            <table>
              <thead>
                <tr>
                  <th>PID</th>
                  <th>AT</th>
                  <th>BT</th>
                  <th>CT</th>
                  <th>TAT</th>
                  <th>WT</th>
                </tr>
              </thead>

              <tbody>
                {result.processes.map(p => (
                  <tr key={p.id}>
                    <td>P{p.id}</td>
                    <td>{p.arrival}</td>
                    <td>{p.burst}</td>
                    <td>{p.completion}</td>
                    <td>{p.turnaround}</td>
                    <td>{p.waiting}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  )
}

export default App