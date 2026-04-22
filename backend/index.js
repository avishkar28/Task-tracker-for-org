require("dotenv/config");

const express = require("express");
const cors = require("cors");
const { PrismaClient } = require("@prisma/client");

console.log("DATABASE_URL:", process.env.DATABASE_URL);

const app = express();
const prisma = new PrismaClient({
  log: ["query", "error", "warn"],
});
const PORT = 5000;

app.use(cors());
app.use(express.json());

// POST /orders - Create new order
app.post("/orders", async (req, res) => {
  try {
    const { vendorName, description, deadline, priority } = req.body;

    if (!vendorName || !description || !deadline || !priority) {
      return res.status(400).json({
        error: "vendorName, description, deadline, and priority are required",
      });
    }

    const order = await prisma.order.create({
      data: {
        vendorName,
        description,
        deadline: new Date(deadline),
        priority,
      },
    });

    return res.status(201).json(order);
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to create order" });
  }
});

// GET /orders - Get all orders with tasks
app.get("/orders", async (_req, res) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        tasks: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.json(orders);
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to fetch orders" });
  }
});

// POST /tasks - Create new task
app.post("/tasks", async (req, res) => {
  try {
    const { orderId, taskName, assignedDate, dueDate } = req.body;

    if (!orderId || !taskName || !assignedDate || !dueDate) {
      return res.status(400).json({
        error: "orderId, taskName, assignedDate, and dueDate are required",
      });
    }

    const task = await prisma.task.create({
      data: {
        orderId: Number(orderId),
        taskName,
        assignedDate: new Date(assignedDate),
        dueDate: new Date(dueDate),
      },
    });

    return res.status(201).json(task);
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to create task" });
  }
});

// GET /tasks - Get all tasks (for debugging)
app.get("/tasks", async (_req, res) => {
  try {
    const tasks = await prisma.task.findMany({
      include: {
        order: {
          select: {
            id: true,
            vendorName: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.json(tasks);
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to fetch tasks" });
  }
});

// GET /tasks/today - Get today's tasks and overdue tasks
app.get("/tasks/today", async (_req, res) => {
  try {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    // Get tasks due today (excluding completed)
    const todaysTasks = await prisma.task.findMany({
      where: {
        dueDate: {
          gte: startOfDay,
          lt: endOfDay,
        },
        status: { not: "completed" },
      },
      orderBy: {
        dueDate: "asc",
      },
    });

    // Get overdue tasks (due date is in the past, not completed)
    const overdueTasks = await prisma.task.findMany({
      where: {
        dueDate: {
          lt: startOfDay,
        },
        status: { not: "completed" },
      },
      orderBy: {
        dueDate: "asc",
      },
    });

    return res.json({
      today: todaysTasks,
      overdue: overdueTasks,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to fetch today's tasks" });
  }
});

// GET /tasks/logs - Get all completed tasks
app.get("/tasks/logs", async (_req, res) => {
  try {
    const completedTasks = await prisma.task.findMany({
      where: {
        status: "completed",
      },
      include: {
        order: {
          select: {
            id: true,
            vendorName: true,
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
    });

    return res.json(completedTasks);
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to fetch task logs" });
  }
});

// PUT /tasks/:id/status - Update task status
app.put("/tasks/:id/status", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid task id" });
    }

    if (!status) {
      return res.status(400).json({ error: "status is required" });
    }

    const validStatuses = ["pending", "processing", "completed"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const updatedTask = await prisma.task.update({
      where: { id },
      data: { status },
    });

    return res.json(updatedTask);
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Task not found" });
    }
    return res.status(500).json({ error: error.message || "Failed to update task status" });
  }
});

// PUT /tasks/:id - Edit task
app.put("/tasks/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { taskName, assignedDate, dueDate } = req.body;

    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid task id" });
    }

    const updateData = {};
    if (taskName !== undefined) updateData.taskName = taskName;
    if (assignedDate !== undefined) updateData.assignedDate = new Date(assignedDate);
    if (dueDate !== undefined) updateData.dueDate = new Date(dueDate);

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: "At least one field to update is required" });
    }

    const updatedTask = await prisma.task.update({
      where: { id },
      data: updateData,
    });

    return res.json(updatedTask);
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Task not found" });
    }
    return res.status(500).json({ error: error.message || "Failed to update task" });
  }
});

// DELETE /tasks/:id - Delete task
app.delete("/tasks/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid task id" });
    }

    const deletedTask = await prisma.task.delete({
      where: { id },
    });

    return res.json({ message: "Task deleted successfully", task: deletedTask });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Task not found" });
    }
    return res.status(500).json({ error: error.message || "Failed to delete task" });
  }
});

// Legacy endpoint for compatibility
app.put("/tasks/:id/complete", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid task id" });
    }

    const updatedTask = await prisma.task.update({
      where: { id },
      data: { status: "completed" },
    });

    return res.json(updatedTask);
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to complete task" });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});

// Seed endpoint - Create test data (only if database is empty)
app.post("/seed", async (req, res) => {
  try {
    // Check if data already exists
    const existingOrders = await prisma.order.count();
    
    if (existingOrders > 0) {
      return res.json({
        message: "Database already has data. Use /seed-add to add more sample data or /seed-clear to reset.",
        existingOrders,
      });
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Create test orders
    const order1 = await prisma.order.create({
      data: {
        vendorName: "Acme Corp",
        description: "Website redesign project",
        deadline: nextWeek,
        priority: "high",
      },
    });

    const order2 = await prisma.order.create({
      data: {
        vendorName: "Tech Solutions Ltd",
        description: "Mobile app development",
        deadline: nextWeek,
        priority: "medium",
      },
    });

    const order3 = await prisma.order.create({
      data: {
        vendorName: "Design Studio",
        description: "UI/UX mockups",
        deadline: today,
        priority: "high",
      },
    });

    // Create test tasks
    await prisma.task.create({
      data: {
        orderId: order1.id,
        taskName: "Design homepage",
        assignedDate: today,
        dueDate: today,
        status: "pending",
      },
    });

    await prisma.task.create({
      data: {
        orderId: order1.id,
        taskName: "Create database schema",
        assignedDate: today,
        dueDate: tomorrow,
        status: "pending",
      },
    });

    await prisma.task.create({
      data: {
        orderId: order1.id,
        taskName: "Setup API endpoints",
        assignedDate: yesterday,
        dueDate: yesterday,
        status: "pending",
      },
    });

    await prisma.task.create({
      data: {
        orderId: order2.id,
        taskName: "Develop login screen",
        assignedDate: today,
        dueDate: tomorrow,
        status: "completed",
      },
    });

    await prisma.task.create({
      data: {
        orderId: order2.id,
        taskName: "Implement push notifications",
        assignedDate: today,
        dueDate: today,
        status: "pending",
      },
    });

    await prisma.task.create({
      data: {
        orderId: order3.id,
        taskName: "Create color palette",
        assignedDate: today,
        dueDate: today,
        status: "pending",
      },
    });

    await prisma.task.create({
      data: {
        orderId: order3.id,
        taskName: "Design button styles",
        assignedDate: today,
        dueDate: tomorrow,
        status: "completed",
      },
    });

    return res.json({
      message: "Database seeded successfully with sample data",
      orders: 3,
      tasks: 7,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to seed database" });
  }
});

// Add sample data without deleting existing data
app.post("/seed-add", async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const twoDaysAgo = new Date(today);
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    // Create additional test orders (without deleting existing ones)
    const order1 = await prisma.order.create({
      data: {
        vendorName: "Marketing Pro",
        description: "Social media campaign planning",
        deadline: tomorrow,
        priority: "medium",
      },
    });

    const order2 = await prisma.order.create({
      data: {
        vendorName: "Content Team",
        description: "Blog post writing and editing",
        deadline: new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000),
        priority: "low",
      },
    });

    // Create tasks for new orders
    await prisma.task.create({
      data: {
        orderId: order1.id,
        taskName: "Create Facebook content",
        assignedDate: today,
        dueDate: today,
        status: "pending",
      },
    });

    await prisma.task.create({
      data: {
        orderId: order1.id,
        taskName: "Schedule Instagram posts",
        assignedDate: today,
        dueDate: tomorrow,
        status: "pending",
      },
    });

    await prisma.task.create({
      data: {
        orderId: order2.id,
        taskName: "Write blog article",
        assignedDate: twoDaysAgo,
        dueDate: today,
        status: "pending",
      },
    });

    await prisma.task.create({
      data: {
        orderId: order2.id,
        taskName: "Edit and proofread",
        assignedDate: today,
        dueDate: tomorrow,
        status: "pending",
      },
    });

    return res.json({
      message: "Additional sample data added successfully",
      newOrders: 2,
      newTasks: 4,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to add sample data" });
  }
});

// Clear all data (be careful!)
app.post("/seed-clear", async (req, res) => {
  try {
    await prisma.task.deleteMany({});
    await prisma.order.deleteMany({});

    return res.json({
      message: "All data cleared successfully",
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to clear database" });
  }
});
