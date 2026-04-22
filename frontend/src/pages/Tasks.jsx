import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import { filterUpcomingTasks } from '../utils/taskFilters'

function Tasks() {
  const [todaysTasks, setTodaysTasks] = useState([])
  const [overdueTasks, setOverdueTasks] = useState([])
  const [upcomingTasks, setUpcomingTasks] = useState([])
  const [upcomingExpanded, setUpcomingExpanded] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingTaskId, setUpdatingTaskId] = useState(null)
  const [orderMap, setOrderMap] = useState({})

  useEffect(() => {
    fetchTodaysTasks()
  }, [])

  const fetchTodaysTasks = async () => {
    try {
      setLoading(true)
      const ordersResponse = await axios.get(`${API_URL}/orders`)
      
      // Create a map of orderId -> order for quick lookup
      const orderLookup = {}
      ordersResponse.data.forEach(order => {
        orderLookup[order.id] = order
      })
      setOrderMap(orderLookup)

      // Fetch today's and overdue tasks
      const response = await axios.get(`${API_URL}/tasks/today`)
      
      // Attach order information to tasks
      const todayWithOrder = (response.data.today || []).map(task => ({
        ...task,
        orderName: orderLookup[task.orderId]?.vendorName || 'Unknown Order'
      }))
      
      const overdueWithOrder = (response.data.overdue || []).map(task => ({
        ...task,
        orderName: orderLookup[task.orderId]?.vendorName || 'Unknown Order'
      }))
      
      setTodaysTasks(todayWithOrder)
      setOverdueTasks(overdueWithOrder)

      // Fetch all tasks from orders to get upcoming ones
      const allTasks = []
      ordersResponse.data.forEach(order => {
        if (order.tasks && Array.isArray(order.tasks)) {
          order.tasks.forEach(task => {
            allTasks.push({
              ...task,
              orderName: order.vendorName
            })
          })
        }
      })
      
      // Get IDs of today's tasks to exclude from upcoming
      const todayTaskIds = (response.data.today || []).map(t => t.id)
      
      // Filter for upcoming tasks using the utility function
      const upcomingTasksList = filterUpcomingTasks(allTasks, todayTaskIds)
      
      setUpcomingTasks(upcomingTasksList)
      setError('')
    } catch (err) {
      setError('Failed to fetch tasks. Make sure the backend is running on port 5000.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      setUpdatingTaskId(taskId)
      const response = await axios.put(`${API_URL}/tasks/${taskId}/status`, { status: newStatus })
      
      setTodaysTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...response.data, orderName: task.orderName } : task
        )
      )
      
      setOverdueTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...response.data, orderName: task.orderName } : task
        )
      )
    } catch (error) {
      alert('Failed to update task')
      console.error(error)
    } finally {
      setUpdatingTaskId(null)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return '#fbbf24'
      case 'processing':
        return '#3b82f6'
      case 'completed':
        return '#10b981'
      default:
        return '#6b7280'
    }
  }

  if (loading) return <div className="page-header"><h2>Loading tasks...</h2></div>

  return (
    <div className="tasks-page">
      <div className="page-header">
        <h2>Tasks</h2>
        <p>Today's tasks and overdue items</p>
      </div>

      {error && <div className="message error">{error}</div>}

      {overdueTasks.length > 0 && (
        <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '1rem', color: '#d84315', borderBottom: '2px solid #ed8936', paddingBottom: '0.5rem' }}>
            ⚠️ Overdue Tasks ({overdueTasks.length})
          </h3>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {overdueTasks.map((task) => (
              <li key={task.id} style={{ background: '#fff5f0', padding: '1rem', marginBottom: '0.75rem', borderRadius: '4px', borderLeft: '4px solid #ed8936' }}>
                <div style={{ marginBottom: '0.5rem' }}>
                  <strong style={{ color: '#333' }}>{task.taskName}</strong>
                  <span style={{ marginLeft: '0.5rem', display: 'inline-block', padding: '0.2rem 0.6rem', backgroundColor: getStatusColor(task.status), color: 'white', borderRadius: '3px', fontSize: '0.75rem', fontWeight: '600' }}>
                    {task.status}
                  </span>
                </div>
                <p style={{ fontSize: '0.85rem', color: '#666', margin: '0.25rem 0' }}>Order: {task.orderName}</p>
                <p style={{ fontSize: '0.9rem', color: '#d84315', margin: '0.25rem 0' }}>Was due: {new Date(task.dueDate).toLocaleString()}</p>
                <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                  {task.status === 'pending' && (
                    <button
                      onClick={() => updateTaskStatus(task.id, 'processing')}
                      disabled={updatingTaskId === task.id}
                      style={{ padding: '0.4rem 0.8rem', backgroundColor: updatingTaskId === task.id ? '#9ca3af' : '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', cursor: updatingTaskId === task.id ? 'not-allowed' : 'pointer', fontSize: '0.85rem', fontWeight: '500', opacity: updatingTaskId === task.id ? 0.6 : 1 }}
                    >
                      {updatingTaskId === task.id ? '⏳ Starting...' : '▶️ Start'}
                    </button>
                  )}
                  {task.status === 'processing' && (
                    <button
                      onClick={() => updateTaskStatus(task.id, 'completed')}
                      disabled={updatingTaskId === task.id}
                      style={{ padding: '0.4rem 0.8rem', backgroundColor: updatingTaskId === task.id ? '#9ca3af' : '#10b981', color: 'white', border: 'none', borderRadius: '4px', cursor: updatingTaskId === task.id ? 'not-allowed' : 'pointer', fontSize: '0.85rem', fontWeight: '500', opacity: updatingTaskId === task.id ? 0.6 : 1 }}
                    >
                      {updatingTaskId === task.id ? '⏳ Completing...' : '✅ Complete'}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {todaysTasks.length === 0 && overdueTasks.length === 0 ? (
        <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', textAlign: 'center' }}>
          <p style={{ color: '#666' }}>No tasks for today</p>
        </div>
      ) : (
        <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h3 style={{ marginBottom: '1rem', color: '#333', borderBottom: '2px solid #667eea', paddingBottom: '0.5rem' }}>
            📅 Today's Tasks ({todaysTasks.length})
          </h3>
          {todaysTasks.length === 0 ? (
            <p style={{ color: '#666' }}>No tasks due today</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {todaysTasks.map((task) => (
                <li key={task.id} style={{ background: '#f9f9f9', padding: '1rem', marginBottom: '0.75rem', borderRadius: '4px', borderLeft: '4px solid', borderLeftColor: getStatusColor(task.status) }}>
                  <div style={{ marginBottom: '0.5rem' }}>
                    <strong style={{ color: '#333' }}>{task.taskName}</strong>
                    <span style={{ marginLeft: '0.5rem', display: 'inline-block', padding: '0.2rem 0.6rem', backgroundColor: getStatusColor(task.status), color: 'white', borderRadius: '3px', fontSize: '0.75rem', fontWeight: '600' }}>
                      {task.status}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: '#666', margin: '0.25rem 0' }}>Order: {task.orderName}</p>
                  <p style={{ fontSize: '0.9rem', color: '#666', margin: '0.25rem 0' }}>Due: {new Date(task.dueDate).toLocaleString()}</p>
                  <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                    {task.status === 'pending' && (
                      <button
                        onClick={() => updateTaskStatus(task.id, 'processing')}
                        disabled={updatingTaskId === task.id}
                        style={{ padding: '0.4rem 0.8rem', backgroundColor: updatingTaskId === task.id ? '#9ca3af' : '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', cursor: updatingTaskId === task.id ? 'not-allowed' : 'pointer', fontSize: '0.85rem', fontWeight: '500', opacity: updatingTaskId === task.id ? 0.6 : 1 }}
                      >
                        {updatingTaskId === task.id ? '⏳ Starting...' : '▶️ Start'}
                      </button>
                    )}
                    {task.status === 'processing' && (
                      <button
                        onClick={() => updateTaskStatus(task.id, 'completed')}
                        disabled={updatingTaskId === task.id}
                        style={{ padding: '0.4rem 0.8rem', backgroundColor: updatingTaskId === task.id ? '#9ca3af' : '#10b981', color: 'white', border: 'none', borderRadius: '4px', cursor: updatingTaskId === task.id ? 'not-allowed' : 'pointer', fontSize: '0.85rem', fontWeight: '500', opacity: updatingTaskId === task.id ? 0.6 : 1 }}
                      >
                        {updatingTaskId === task.id ? '⏳ Completing...' : '✅ Complete'}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Upcoming Tasks Section */}
      <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, color: '#333', borderBottom: '2px solid #10b981', paddingBottom: '0.5rem', flex: 1 }}>
            📋 UPCOMING TASKS ({upcomingTasks.length})
          </h3>
          <button
            onClick={() => setUpcomingExpanded(!upcomingExpanded)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '18px',
              padding: '0',
              marginLeft: '1rem',
              color: '#666'
            }}
          >
            {upcomingExpanded ? '▼' : '▶'}
          </button>
        </div>
        
        {upcomingExpanded && (
          <>
            {upcomingTasks.length === 0 ? (
              <p style={{ color: '#666' }}>No upcoming tasks</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {upcomingTasks.map((task) => (
                  <li key={task.id} style={{ background: '#f0f9f4', padding: '1rem', marginBottom: '0.75rem', borderRadius: '4px', borderLeft: '4px solid #10b981' }}>
                    <div style={{ marginBottom: '0.5rem' }}>
                      <strong style={{ color: '#333' }}>{task.taskName}</strong>
                      <span style={{ marginLeft: '0.5rem', display: 'inline-block', padding: '0.2rem 0.6rem', backgroundColor: getStatusColor(task.status), color: 'white', borderRadius: '3px', fontSize: '0.75rem', fontWeight: '600' }}>
                        {task.status}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: '#666', margin: '0.25rem 0' }}>Order: {task.orderName}</p>
                    <p style={{ fontSize: '0.9rem', color: '#666', margin: '0.25rem 0' }}>Due: {new Date(task.dueDate).toLocaleString()}</p>
                    <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                      {task.status === 'pending' && (
                        <button
                          onClick={() => updateTaskStatus(task.id, 'processing')}
                          disabled={updatingTaskId === task.id}
                          style={{ padding: '0.4rem 0.8rem', backgroundColor: updatingTaskId === task.id ? '#9ca3af' : '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', cursor: updatingTaskId === task.id ? 'not-allowed' : 'pointer', fontSize: '0.85rem', fontWeight: '500', opacity: updatingTaskId === task.id ? 0.6 : 1 }}
                        >
                          {updatingTaskId === task.id ? '⏳ Starting...' : '▶️ Start'}
                        </button>
                      )}
                      {task.status === 'processing' && (
                        <button
                          onClick={() => updateTaskStatus(task.id, 'completed')}
                          disabled={updatingTaskId === task.id}
                          style={{ padding: '0.4rem 0.8rem', backgroundColor: updatingTaskId === task.id ? '#9ca3af' : '#10b981', color: 'white', border: 'none', borderRadius: '4px', cursor: updatingTaskId === task.id ? 'not-allowed' : 'pointer', fontSize: '0.85rem', fontWeight: '500', opacity: updatingTaskId === task.id ? 0.6 : 1 }}
                        >
                          {updatingTaskId === task.id ? '⏳ Completing...' : '✅ Complete'}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default Tasks
