import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { API_URL } from '../config'
import './OrderDetails.css'

function OrderDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  
  // Main state
  const [order, setOrder] = useState(null)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('tasks')

  // Task form state
  const [formData, setFormData] = useState({
    taskName: '',
    assignedDate: '',
    dueDate: ''
  })
  const [creatingTask, setCreatingTask] = useState(false)
  const [formMessage, setFormMessage] = useState({ text: '', type: '' })

  // Task action state
  const [updatingTaskId, setUpdatingTaskId] = useState(null)

  useEffect(() => {
    fetchOrderDetails()
  }, [id])

  const fetchOrderDetails = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_URL}/orders`)
      const foundOrder = response.data.find((o) => o.id === parseInt(id))
      if (foundOrder) {
        setOrder(foundOrder)
        setTasks(foundOrder.tasks || [])
        setError('')
      } else {
        setError('Order not found')
      }
    } catch (err) {
      setError('Failed to fetch order details')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleFormChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }))
  }

  const handleAddTask = async (e) => {
    e.preventDefault()

    if (!formData.taskName || !formData.assignedDate || !formData.dueDate) {
      setFormMessage({ text: 'Please fill in all fields', type: 'error' })
      return
    }

    try {
      setCreatingTask(true)
      const response = await axios.post(`${API_URL}/tasks`, {
        orderId: parseInt(id),
        taskName: formData.taskName,
        assignedDate: formData.assignedDate,
        dueDate: formData.dueDate
      })

      setTasks((prev) => [...prev, response.data])
      setFormData({ taskName: '', assignedDate: '', dueDate: '' })
      setFormMessage({ text: '✓ Task created successfully', type: 'success' })
      setTimeout(() => setFormMessage({ text: '', type: '' }), 3000)
    } catch (err) {
      setFormMessage({ text: err.response?.data?.error || 'Failed to create task', type: 'error' })
      console.error(err)
    } finally {
      setCreatingTask(false)
    }
  }

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      setUpdatingTaskId(taskId)
      const response = await axios.put(`${API_URL}/tasks/${taskId}/status`, {
        status: newStatus
      })
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? response.data : task
        )
      )
    } catch (error) {
      console.error('Failed to update task status', error)
    } finally {
      setUpdatingTaskId(null)
    }
  }

  const deleteTask = async (taskId) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await axios.delete(`${API_URL}/tasks/${taskId}`)
        setTasks((prev) => prev.filter((t) => t.id !== taskId))
      } catch (error) {
        console.error('Failed to delete task', error)
      }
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

  const getPriorityColor = (priority) => {
    const colors = {
      high: '#ef4444',
      medium: '#f59e0b',
      low: '#10b981',
    }
    return colors[priority] || '#6b7280'
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const completedCount = tasks.filter(t => t.status === 'completed').length
  const totalCount = tasks.length
  const progressPercentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading order details...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="error-container">
        <p className="error-message">{error}</p>
        <button onClick={() => navigate('/orders')} className="btn-back">
          ← Back to Orders
        </button>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="error-container">
        <p className="error-message">Order not found</p>
        <button onClick={() => navigate('/orders')} className="btn-back">
          ← Back to Orders
        </button>
      </div>
    )
  }

  return (
    <div className="order-details-container">
      {/* Header */}
      <div className="details-header">
        <button onClick={() => navigate('/orders')} className="btn-back-small">
          ← Back
        </button>
        <div className="header-info">
          <h1 className="order-title">Order #{order.id}</h1>
          <p className="order-subtitle">{order.vendorName}</p>
        </div>
      </div>

      {/* Top Info Section */}
      <div className="info-section">
        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">Vendor</span>
            <p className="info-value">{order.vendorName}</p>
          </div>
          <div className="info-item">
            <span className="info-label">Deadline</span>
            <p className="info-value">{formatDate(order.deadline)}</p>
          </div>
          <div className="info-item">
            <span className="info-label">Priority</span>
            <div className="priority-badge" style={{ backgroundColor: getPriorityColor(order.priority) }}>
              {order.priority.charAt(0).toUpperCase() + order.priority.slice(1)}
            </div>
          </div>
          <div className="info-item">
            <span className="info-label">Description</span>
            <p className="info-value">{order.description}</p>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="progress-container">
        <div className="progress-header">
          <span className="progress-label">Task Progress</span>
          <span className="progress-percentage">{progressPercentage}%</span>
        </div>
        <div className="progress-bar-wrapper">
          <div className="progress-bar-bg">
            <div className="progress-bar-fill" style={{ width: `${progressPercentage}%` }}></div>
          </div>
          <p className="progress-text">{completedCount} of {totalCount} tasks completed</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs-section">
        <div className="tabs-header">
          <button
            className={`tab-btn ${activeTab === 'tasks' ? 'active' : ''}`}
            onClick={() => setActiveTab('tasks')}
          >
            📋 Tasks ({tasks.length})
          </button>
          <button
            className={`tab-btn ${activeTab === 'logs' ? 'active' : ''}`}
            onClick={() => setActiveTab('logs')}
          >
            📝 Logs
          </button>
        </div>

        {/* Tasks Tab */}
        {activeTab === 'tasks' && (
          <div className="tab-content">
            <div className="tasks-content">
              {/* Task List */}
              <div className="task-list-section">
                <h3 className="section-title">Tasks</h3>
                {formMessage.text && (
                  <div className={`message-banner ${formMessage.type}`}>
                    {formMessage.text}
                  </div>
                )}

                {tasks.length === 0 ? (
                  <div className="empty-state">
                    <p className="empty-icon">📭</p>
                    <p className="empty-text">No tasks yet</p>
                  </div>
                ) : (
                  <div className="tasks-grid">
                    {tasks.map((task) => {
                      const badge = getStatusBadge(task.status)
                      return (
                        <div key={task.id} className="task-card">
                          <div className="task-card-header">
                            <h4 className="task-name">{task.taskName}</h4>
                            <span className="status-badge" style={{ backgroundColor: badge.color }}>
                              {badge.label}
                            </span>
                          </div>

                          <div className="task-card-body">
                            <p className="task-meta">
                              <span className="meta-icon">📅</span>
                              Due: {formatDate(task.dueDate)}
                            </p>
                          </div>

                          <div className="task-card-footer">
                            {task.status === 'pending' && (
                              <button
                                className="task-btn task-btn-start"
                                onClick={() => updateTaskStatus(task.id, 'processing')}
                                disabled={updatingTaskId === task.id}
                              >
                                {updatingTaskId === task.id ? '⏳' : '▶️'} Start
                              </button>
                            )}
                            {task.status === 'processing' && (
                              <button
                                className="task-btn task-btn-complete"
                                onClick={() => updateTaskStatus(task.id, 'completed')}
                                disabled={updatingTaskId === task.id}
                              >
                                {updatingTaskId === task.id ? '⏳' : '✅'} Complete
                              </button>
                            )}
                            <button
                              className="task-btn task-btn-delete"
                              onClick={() => deleteTask(task.id)}
                            >
                              🗑️ Delete
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Add Task Form */}
              <div className="add-task-section">
                <h3 className="section-title">Add New Task</h3>
                <form onSubmit={handleAddTask} className="task-form">
                  <div className="form-group">
                    <label htmlFor="taskName">Task Name</label>
                    <input
                      type="text"
                      id="taskName"
                      name="taskName"
                      value={formData.taskName}
                      onChange={handleFormChange}
                      placeholder="Enter task name"
                      required
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="assignedDate">Assigned Date</label>
                      <input
                        type="datetime-local"
                        id="assignedDate"
                        name="assignedDate"
                        value={formData.assignedDate}
                        onChange={handleFormChange}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="dueDate">Due Date</label>
                      <input
                        type="datetime-local"
                        id="dueDate"
                        name="dueDate"
                        value={formData.dueDate}
                        onChange={handleFormChange}
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn-submit"
                    disabled={creatingTask}
                  >
                    {creatingTask ? '⏳ Adding...' : '➕ Add Task'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Logs Tab */}
        {activeTab === 'logs' && (
          <div className="tab-content">
            <div className="logs-section">
              <div className="log-entry">
                <span className="log-time">Now</span>
                <p className="log-message">Order #<strong>{order.id}</strong> viewed</p>
              </div>
              <div className="log-entry">
                <span className="log-time">Today</span>
                <p className="log-message">Order created for <strong>{order.vendorName}</strong></p>
              </div>
              <div className="log-entry">
                <span className="log-time">Today</span>
                <p className="log-message">{tasks.filter(t => t.status === 'completed').length} task{tasks.filter(t => t.status === 'completed').length !== 1 ? 's' : ''} completed</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default OrderDetails
