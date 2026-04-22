import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'

function Logs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchLogs()
  }, [])

  const fetchLogs = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_URL}/tasks/logs`)
      setLogs(response.data || [])
      setError('')
    } catch (err) {
      setError('Failed to fetch task logs')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div className="page-header"><h2>Loading logs...</h2></div>
  if (error) return <div className="message error">{error}</div>

  return (
    <div className="logs-page">
      <div className="page-header">
        <h2>Task Logs</h2>
        <p style={{ color: '#666', marginTop: '0.5rem' }}>Completed tasks history</p>
      </div>

      {logs.length === 0 ? (
        <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', textAlign: 'center' }}>
          <p style={{ color: '#999' }}>No completed tasks yet</p>
        </div>
      ) : (
        <div style={{ background: 'white', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ backgroundColor: '#f5f5f5', borderBottom: '2px solid #e5e5e5' }}>
              <tr>
                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600', color: '#333' }}>Task Name</th>
                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600', color: '#333' }}>Order ID</th>
                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600', color: '#333' }}>Vendor</th>
                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600', color: '#333' }}>Status</th>
                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600', color: '#333' }}>Completed On</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr
                  key={log.id}
                  style={{
                    borderBottom: '1px solid #e5e5e5',
                    '&:hover': { backgroundColor: '#f9f9f9' },
                    transition: 'background-color 0.2s'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f9f9f9')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <td style={{ padding: '1rem', color: '#333' }}>
                    <strong>{log.taskName}</strong>
                  </td>
                  <td style={{ padding: '1rem', color: '#666' }}>
                    Order #{log.orderId}
                  </td>
                  <td style={{ padding: '1rem', color: '#666' }}>
                    {log.order?.vendorName || 'N/A'}
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '0.4rem 0.8rem',
                        backgroundColor: '#10b981',
                        color: 'white',
                        borderRadius: '4px',
                        fontSize: '0.85rem',
                        fontWeight: '600'
                      }}
                    >
                      ✓ Completed
                    </span>
                  </td>
                  <td style={{ padding: '1rem', color: '#666' }}>
                    {new Date(log.updatedAt).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f0f4ff', borderRadius: '8px', textAlign: 'center' }}>
        <p style={{ color: '#667eea', fontWeight: 'bold' }}>Total Completed Tasks: {logs.length}</p>
      </div>
    </div>
  )
}

export default Logs
