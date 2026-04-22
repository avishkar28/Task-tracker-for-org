import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { API_URL } from '../config'

function CreateOrder() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    vendorName: '',
    description: '',
    deadline: '',
    priority: 'medium'
  })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.vendorName || !formData.description || !formData.deadline || !formData.priority) {
      setMessage('Please fill in all fields')
      setMessageType('error')
      return
    }

    try {
      setLoading(true)
      const response = await axios.post('http://localhost:5000/orders', {
        vendorName: formData.vendorName,
        description: formData.description,
        deadline: formData.deadline,
        priority: formData.priority
      })

      setMessage(`✓ Order created successfully! Redirecting...`)
      setMessageType('success')

      setTimeout(() => {
        navigate(`/order/${response.data.id}`)
      }, 1500)
    } catch (error) {
      setMessage(
        error.response?.data?.error || 'Failed to create order. Make sure the backend is running on port 5000.'
      )
      setMessageType('error')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="create-order-page">
      <div className="page-header">
        <h2>Create New Order</h2>
        <p>Fill in the details to create a new order</p>
      </div>

      {message && (
        <div className={`message ${messageType}`}>
          {message}
        </div>
      )}

      <div className="form-container">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="vendorName">Vendor Name *</label>
            <input
              type="text"
              id="vendorName"
              name="vendorName"
              value={formData.vendorName}
              onChange={handleChange}
              placeholder="Enter vendor name"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description *</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Enter order description"
              required
            ></textarea>
          </div>

          <div className="form-group">
            <label htmlFor="deadline">Deadline *</label>
            <input
              type="datetime-local"
              id="deadline"
              name="deadline"
              value={formData.deadline}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="priority">Priority *</label>
            <select
              id="priority"
              name="priority"
              value={formData.priority}
              onChange={handleChange}
              required
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? 'Creating...' : 'Create Order'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default CreateOrder
