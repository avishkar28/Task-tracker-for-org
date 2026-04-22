import React from 'react'
import { Outlet, useLocation, Link } from 'react-router-dom'
import './Layout.css'

function Layout() {
  const location = useLocation()

  const navItems = [
    { label: 'Dashboard', path: '/', icon: '≡' },
    { label: 'Orders', path: '/orders', icon: '▦' },
    { label: 'Tasks', path: '/tasks', icon: '☐' },
    { label: 'Logs', path: '/logs', icon: '≫' },
  ]

  const getPageTitle = () => {
    const titleMap = {
      '/': 'Dashboard',
      '/orders': 'Orders',
      '/order': 'Order Details',
      '/create-order': 'Create New Order',
      '/tasks': 'Tasks',
      '/logs': 'Logs',
    }
    return titleMap[location.pathname] || titleMap[location.pathname.split('/')[1]] || 'Dashboard'
  }

  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/'
    }
    return location.pathname.startsWith(path)
  }

  return (
    <div className="layout-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo-container">
            <div className="logo-icon">N</div>
            <h2>Freelance</h2>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <Link to="/create-order" className="new-order-btn">
            <span className="btn-icon">+</span>
            New Order
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-layout">
        {/* Header */}
        <header className="header">
          <h1 className="page-title">{getPageTitle()}</h1>

          <div className="header-right">
            <div className="search-box">
              <input
                type="text"
                placeholder="Search..."
                className="search-input"
              />
              <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
            </div>

            <button className="header-icon-btn notification-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
              <span className="notification-dot"></span>
            </button>

            <button className="profile-circle">
              <span>A</span>
            </button>
          </div>
        </header>

        {/* Content Area */}
        <main className="content-area">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default Layout
