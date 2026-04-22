import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import { API_URL } from '../config'
import './Orders.css'

function Orders() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Filter states
  const [searchQuery, setSearchQuery] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [vendorFilter, setVendorFilter] = useState('all')

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_URL}/orders`)
      setOrders(response.data || [])
      setError('')
    } catch (err) {
      setError('Failed to fetch orders. Make sure the backend is running on port 5000.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Get unique values for filter dropdowns
  const uniqueVendors = useMemo(() => {
    return [...new Set(orders.map(o => o.vendorName))].sort()
  }, [orders])

  const uniquePriorities = useMemo(() => {
    return [...new Set(orders.map(o => o.priority))].sort()
  }, [orders])

  const uniqueStatuses = useMemo(() => {
    return [...new Set(orders.map(o => o.status))].sort()
  }, [orders])

  // Filter and search logic
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesSearch = searchQuery === '' ||
        order.vendorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.id.toString().includes(searchQuery)

      const matchesPriority = priorityFilter === 'all' || order.priority === priorityFilter
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter
      const matchesVendor = vendorFilter === 'all' || order.vendorName === vendorFilter

      return matchesSearch && matchesPriority && matchesStatus && matchesVendor
    })
  }, [orders, searchQuery, priorityFilter, statusFilter, vendorFilter])

  const handleRowClick = (orderId) => {
    navigate(`/order/${orderId}`)
  }

  const resetFilters = () => {
    setSearchQuery('')
    setPriorityFilter('all')
    setStatusFilter('all')
    setVendorFilter('all')
  }

  const getPriorityColor = (priority) => {
    const colors = {
      high: '#ff9a56',
      medium: '#ffc85a',
      low: '#7cc576',
      urgent: '#ff9a56',
    }
    return colors[priority] || '#999999'
  }

  const getStatusColor = (status) => {
    const colors = {
      pending: '#ffc85a',
      active: '#1e5ba8',
      completed: '#7cc576',
      on_hold: '#997404',
    }
    return colors[status] || '#999999'
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="orders-loading">
        <div className="loading-spinner"></div>
        <p>Loading orders...</p>
      </div>
    )
  }

  return (
    <div className="orders-container">
      {/* Toolbar */}
      <div className="orders-toolbar">
        <div className="toolbar-left">
          <h1 className="toolbar-title">Orders</h1>
          <p className="toolbar-subtitle">{filteredOrders.length} total</p>
        </div>
        <Link to="/create-order" className="btn-primary">
          <span className="btn-icon">+</span>
          Add Order
        </Link>
      </div>

      {/* Search and Filters */}
      <div className="filters-section">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="Search by vendor, ID, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="m21 21-4.35-4.35"></path>
          </svg>
        </div>

        <div className="filters-group">
          <select
            value={vendorFilter}
            onChange={(e) => setVendorFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Vendors</option>
            {uniqueVendors.map(vendor => (
              <option key={vendor} value={vendor}>{vendor}</option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Priorities</option>
            {uniquePriorities.map(priority => (
              <option key={priority} value={priority}>
                {priority.charAt(0).toUpperCase() + priority.slice(1)}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Statuses</option>
            {uniqueStatuses.map(status => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
              </option>
            ))}
          </select>

          {(searchQuery || priorityFilter !== 'all' || statusFilter !== 'all' || vendorFilter !== 'all') && (
            <button onClick={resetFilters} className="btn-reset">
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button onClick={() => setError('')} className="error-close">×</button>
        </div>
      )}

      {/* Orders Table */}
      {filteredOrders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h3>No orders found</h3>
          <p>
            {orders.length === 0
              ? "No orders yet. Create one to get started!"
              : "Try adjusting your filters or search"}
          </p>
          {orders.length === 0 ? (
            <Link to="/create-order" className="btn-secondary">
              Create Order
            </Link>
          ) : (
            <button onClick={resetFilters} className="btn-secondary">
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Vendor</th>
                <th>Priority</th>
                <th>Deadline</th>
                <th>Status</th>
                <th>Tasks</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr
                  key={order.id}
                  className="table-row"
                  onClick={() => handleRowClick(order.id)}
                >
                  <td className="cell-id">
                    <span className="order-id">#{order.id}</span>
                  </td>
                  <td className="cell-vendor">
                    <span className="vendor-name">{order.vendorName}</span>
                    <p className="vendor-description">{order.description.substring(0, 40)}...</p>
                  </td>
                  <td className="cell-priority">
                    <span
                      className="priority-badge"
                      style={{ backgroundColor: getPriorityColor(order.priority) }}
                    >
                      {order.priority.charAt(0).toUpperCase() + order.priority.slice(1)}
                    </span>
                  </td>
                  <td className="cell-deadline">
                    {formatDate(order.deadline)}
                  </td>
                  <td className="cell-status">
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(order.status) }}
                    >
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1).replace('_', ' ')}
                    </span>
                  </td>
                  <td className="cell-tasks">
                    <span className="task-count">
                      {order.tasks?.length || 0} task{order.tasks?.length !== 1 ? 's' : ''}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Orders
