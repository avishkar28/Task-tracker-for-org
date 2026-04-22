import React, { useState, useEffect, useMemo } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import { filterUpcomingTasks } from '../utils/taskFilters'
import './Dashboard.css'

function Dashboard() {
  const [todayTasks, setTodayTasks] = useState([])
  const [upcomingTasks, setUpcomingTasks] = useState([])
  const [allOrders, setAllOrders] = useState([])
  const [upcomingExpanded, setUpcomingExpanded] = useState(true)
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingTasks: 0,
    completedToday: 0,
    overdueTasks: 0,
  })
  const [loading, setLoading] = useState(true)
  const [updatingTaskId, setUpdatingTaskId] = useState(null)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)

      // Fetch all orders (which includes tasks)
      const ordersResponse = await axios.get(`${API_URL}/orders`)
      const orders = ordersResponse.data || []
      setAllOrders(orders)

      // Fetch today's tasks and overdue tasks
      const tasksResponse = await axios.get(`${API_URL}/tasks/today`)
      const { today: todaysList = [], overdue: overdueList = [] } = tasksResponse.data || {}

      // Combine today's tasks and overdue tasks
      const allTodayTasks = [...(todaysList || []), ...(overdueList || [])]

      // Enrich tasks with order information
      const enrichedTodayTasks = allTodayTasks.map(task => {
        const order = orders.find(o => o.id === task.orderId)
        return {
          ...task,
          orderName: order?.vendorName || 'Unknown Order',
        }
      })

      setTodayTasks(enrichedTodayTasks)

      // Fetch all tasks from orders to filter upcoming ones
      const allTasks = []
      orders.forEach(order => {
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
      const todayTaskIds = allTodayTasks.map(t => t.id)
      
      // Filter for upcoming tasks using the utility function
      const upcomingTasksList = filterUpcomingTasks(allTasks, todayTaskIds)
      
      // Enrich upcoming tasks with order information (already have orderName from above)
      setUpcomingTasks(upcomingTasksList)

      // Calculate stats from all orders
      let pendingCount = 0
      let completedCount = 0
      let overdueCount = 0
      const now = new Date()
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const tomorrowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)

      orders.forEach((order) => {
        order.tasks?.forEach((task) => {
          if (task.status === 'pending') {
            pendingCount++
            const dueDate = new Date(task.dueDate)
            if (dueDate < now) {
              overdueCount++
            }
          } else if (task.status === 'completed') {
            const completedDate = new Date(task.updatedAt)
            if (completedDate >= todayStart && completedDate < tomorrowStart) {
              completedCount++
            }
          }
        })
      })

      setStats({
        totalOrders: orders.length,
        pendingTasks: pendingCount,
        completedToday: completedCount,
        overdueTasks: overdueCount,
      })
    } catch (err) {
      console.error('Failed to fetch dashboard data', err)
    } finally {
      setLoading(false)
    }
  }

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      setUpdatingTaskId(taskId)
      await axios.put(`${API_URL}/tasks/${taskId}/status`, { status: newStatus })
      await fetchDashboardData()
    } catch (error) {
      console.error('Failed to update task status', error)
    } finally {
      setUpdatingTaskId(null)
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      pending: { label: 'Pending', color: '#f59e0b' },
      processing: { label: 'In Progress', color: '#3b82f6' },
      completed: { label: 'Completed', color: '#10b981' },
    }
    return badges[status] || { label: status, color: '#6b7280' }
  }

  const getTimeUntilDue = (dueDate) => {
    const now = new Date()
    const due = new Date(dueDate)
    const diffMs = due - now
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))

    if (diffMs < 0) return { text: 'Overdue', ms: -1 }
    if (diffHours === 0) return { text: `${diffMins}m left`, ms: diffMins * 60 * 1000 }
    if (diffHours < 24) return { text: `${diffHours}h ${diffMins}m left`, ms: diffHours * 60 * 60 * 1000 }
    return { text: `${Math.floor(diffMs / (1000 * 60 * 60 * 24))}d left`, ms: diffMs }
  }

  const getUrgencyLevel = (dueDate) => {
    const now = new Date()
    const due = new Date(dueDate)
    const diffMs = due - now
    const diffHours = diffMs / (1000 * 60 * 60)

    if (diffMs < 0) return { level: 'overdue', icon: '🔴', label: 'OVERDUE', color: '#ef4444' }
    if (diffHours < 1) return { level: 'critical', icon: '🔴', label: 'URGENT', color: '#ff9a56' }
    if (diffHours < 4) return { level: 'high', icon: '🟠', label: 'HIGH', color: '#ffc85a' }
    if (diffHours < 8) return { level: 'medium', icon: '🟡', label: 'MEDIUM', color: '#ffc85a' }
    return { level: 'low', icon: '🟢', label: 'LOW', color: '#7cc576' }
  }

  // Sort today's tasks by urgency (most urgent first)
  const sortedTodayTasks = useMemo(() => {
    const uncompletedTasks = todayTasks.filter(task => task.status !== 'completed')
    return uncompletedTasks.sort((a, b) => {
      const urgencyA = getUrgencyLevel(a.dueDate)
      const urgencyB = getUrgencyLevel(b.dueDate)
      
      const urgencyOrder = { overdue: 0, critical: 1, high: 2, medium: 3, low: 4 }
      return urgencyOrder[urgencyA.level] - urgencyOrder[urgencyB.level]
    })
  }, [todayTasks])

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading your dashboard...</p>
      </div>
    )
  }

  return (
    <div className="dashboard-container">
      {/* Top Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">≡</div>
          <div className="stat-content">
            <p className="stat-label">Total Orders</p>
            <h3 className="stat-value">{stats.totalOrders}</h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">⧖</div>
          <div className="stat-content">
            <p className="stat-label">Pending Tasks</p>
            <h3 className="stat-value">{stats.pendingTasks}</h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">✓</div>
          <div className="stat-content">
            <p className="stat-label">Completed Today</p>
            <h3 className="stat-value">{stats.completedToday}</h3>
          </div>
        </div>
      </div>

      {/* Today's Tasks Section */}
      <div className="tasks-section">
        <h2 className="section-title">TODAY'S TASKS</h2>
        
        {sortedTodayTasks.length === 0 ? (
          <div className="empty-state">
            <p>No tasks today. Great job!</p>
          </div>
        ) : (
          <div className="tasks-grid">
            {sortedTodayTasks.map((task) => {
              const urgency = getUrgencyLevel(task.dueDate)
              const timeInfo = getTimeUntilDue(task.dueDate)
              return (
                <div key={task.id} className="task-row">
                  <div className="task-checkbox">
                    <input
                      type="checkbox"
                      disabled={task.status === 'completed'}
                      defaultChecked={task.status === 'completed'}
                    />
                  </div>
                  <div className="task-info">
                    <p className="task-vendor">{task.orderName}</p>
                    <p className="task-desc">{task.taskName}</p>
                  </div>
                  <span className="urgency-badge" style={{ backgroundColor: urgency.color }}>
                    {urgency.label}
                  </span>
                  <span className="task-date">{timeInfo.text}</span>
                  {task.status !== 'completed' && (
                    <button
                      className="task-complete-btn"
                      onClick={() => updateTaskStatus(task.id, 'completed')}
                      disabled={updatingTaskId === task.id}
                    >
                      {updatingTaskId === task.id ? 'Marking...' : 'Mark Done'}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Upcoming Tasks Section */}
      <div className="tasks-section">
        <div className="section-header">
          <h2 className="section-title">UPCOMING TASKS</h2>
          <button
            className="section-toggle"
            onClick={() => setUpcomingExpanded(!upcomingExpanded)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '18px',
              padding: '0',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {upcomingExpanded ? '▼' : '▶'}
          </button>
        </div>

        {upcomingExpanded && (
          <>
            {upcomingTasks.length === 0 ? (
              <div className="empty-state">
                <p>No upcoming tasks</p>
              </div>
            ) : (
              <div className="tasks-grid">
                {upcomingTasks.map((task) => {
                  const urgency = getUrgencyLevel(task.dueDate)
                  const timeInfo = getTimeUntilDue(task.dueDate)
                  return (
                    <div key={task.id} className="task-row">
                      <div className="task-checkbox">
                        <input
                          type="checkbox"
                          disabled={task.status === 'completed'}
                          defaultChecked={task.status === 'completed'}
                        />
                      </div>
                      <div className="task-info">
                        <p className="task-vendor">{task.orderName}</p>
                        <p className="task-desc">{task.taskName}</p>
                      </div>
                      <span className="urgency-badge" style={{ backgroundColor: urgency.color }}>
                        {urgency.label}
                      </span>
                      <span className="task-date">{timeInfo.text}</span>
                      {task.status !== 'completed' && (
                        <button
                          className="task-complete-btn"
                          onClick={() => updateTaskStatus(task.id, 'completed')}
                          disabled={updatingTaskId === task.id}
                        >
                          {updatingTaskId === task.id ? 'Marking...' : 'Mark Done'}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default Dashboard
