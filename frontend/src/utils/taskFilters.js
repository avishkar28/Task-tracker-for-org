/**
 * Task filtering utility functions
 */

/**
 * Get the date part only (ignoring time)
 */
const getDateOnly = (date) => {
  const d = new Date(date)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

/**
 * Filter upcoming tasks from a list of all tasks
 * Upcoming = assigned date is in the future, not completed, not overdue
 * 
 * @param {Array} allTasks - All tasks from the API
 * @param {Array} todayTaskIds - IDs of tasks already in "Today's Tasks"
 * @param {Date} currentDate - Current date to compare against
 * @returns {Array} - Filtered upcoming tasks sorted by assignedDate ascending
 */
export const filterUpcomingTasks = (allTasks = [], todayTaskIds = [], currentDate = new Date()) => {
  const today = getDateOnly(currentDate)
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)

  return allTasks
    .filter((task) => {
      // Exclude completed tasks
      if (task.status === 'completed') return false

      // Exclude tasks already in today's tasks
      if (todayTaskIds.includes(task.id)) return false

      // Get the assigned date (fallback to dueDate if assignedDate missing)
      const dateToCheck = task.assignedDate || task.dueDate
      if (!dateToCheck) return false

      const assignedDate = getDateOnly(new Date(dateToCheck))

      // Task is upcoming if assignedDate is >= tomorrow (after today)
      if (assignedDate < tomorrow) return false

      // Exclude overdue tasks (dueDate should not be before today)
      const dueDate = getDateOnly(new Date(task.dueDate))
      if (dueDate < today) return false

      return true
    })
    .sort((a, b) => {
      const dateA = getDateOnly(new Date(a.assignedDate || a.dueDate))
      const dateB = getDateOnly(new Date(b.assignedDate || b.dueDate))
      return dateA - dateB
    })
}

/**
 * Filter today's tasks from a list of all tasks
 * Today = assigned date is today, not completed, not overdue
 * 
 * @param {Array} allTasks - All tasks from the API
 * @param {Date} currentDate - Current date to compare against
 * @returns {Array} - Filtered today's tasks sorted by urgency
 */
export const filterTodaysTasks = (allTasks = [], currentDate = new Date()) => {
  const today = getDateOnly(currentDate)
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)

  return allTasks.filter((task) => {
    // Exclude completed tasks
    if (task.status === 'completed') return false

    // Get assigned date (fallback to dueDate)
    const dateToCheck = task.assignedDate || task.dueDate
    if (!dateToCheck) return false

    const assignedDate = getDateOnly(new Date(dateToCheck))

    // Task is today if assignedDate is today
    return assignedDate.getTime() === today.getTime()
  })
}

/**
 * Filter overdue tasks from a list of all tasks
 * Overdue = dueDate is before today, not completed
 * 
 * @param {Array} allTasks - All tasks from the API
 * @param {Date} currentDate - Current date to compare against
 * @returns {Array} - Filtered overdue tasks sorted by dueDate descending (most overdue first)
 */
export const filterOverdueTasks = (allTasks = [], currentDate = new Date()) => {
  const today = getDateOnly(currentDate)

  return allTasks
    .filter((task) => {
      // Exclude completed tasks
      if (task.status === 'completed') return false

      const dueDate = getDateOnly(new Date(task.dueDate))
      return dueDate < today
    })
    .sort((a, b) => {
      const dateA = getDateOnly(new Date(a.dueDate))
      const dateB = getDateOnly(new Date(b.dueDate))
      return dateA - dateB
    })
}

/**
 * Format date for display
 */
export const formatTaskDate = (date) => {
  if (!date) return 'No date'
  const d = new Date(date)
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
  })
}
