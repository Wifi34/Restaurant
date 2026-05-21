import http from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  FRONTEND_URL
];

// 1. Create HTTP Server wrapper
const server = http.createServer(app);

// 2. Attach Socket.io Server with CORS access
const io = new Server(server, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  }
});

// Store io reference in Express app so controllers can access it
app.set('io', io);

// 3. Socket Event Orchestrator
io.on('connection', (socket) => {
  console.log(`[Socket Server] Client connected: ${socket.id}`);

  // Join Room based on User Authentication Handshake
  socket.on('join', (userContext) => {
    if (!userContext || !userContext.id) return;
    
    const { id, role } = userContext;
    
    // Join a general role-specific room (e.g. role:admin, role:kitchen, role:waiter)
    if (role) {
      const roleRoom = `role:${role}`;
      socket.join(roleRoom);
      console.log(`[Socket Server] User ${id} (Role: ${role}) joined room: ${roleRoom}`);
    }

    // Join private personal notification room (e.g. customer:4)
    const personalRoom = `customer:${id}`;
    socket.join(personalRoom);
    console.log(`[Socket Server] User ${id} joined personal room: ${personalRoom}`);
  });

  // Real-time synchronization event relays
  // These act as broker paths to broadcast updates across other connected terminals instantly.
  socket.on('table:change', (tableData) => {
    // Broadcast to everyone else
    socket.broadcast.emit('table:update', tableData);
  });

  socket.on('order:create', (orderData) => {
    // Broadcast to kitchen staff and admins
    io.to('role:kitchen').to('role:admin').emit('order:new', orderData);
  });

  socket.on('order:status_change', (orderData) => {
    // Broadcast updated order to waiter, kitchen, and customer rooms
    io.to('role:waiter')
      .to('role:admin')
      .to(`customer:${orderData.customer_id}`)
      .emit('order:update', orderData);
  });

  socket.on('kitchen:item_ready', (itemData) => {
    // Notify waiters that a dish is ready for service
    io.to('role:waiter').to('role:admin').emit('notification:new', {
      type: 'kitchen',
      message: `Dish '${itemData.name}' is READY for Table ${itemData.table_number}!`,
      created_at: new Date()
    });
  });

  socket.on('disconnect', () => {
    console.log(`[Socket Server] Client disconnected: ${socket.id}`);
  });
});

// 4. Listen on Designated Network Port
server.listen(PORT, () => {
  console.log('\n============================================================');
  console.log(`🚀 DineFlow AI POS Server is RUNNING on Port: ${PORT}`);
  console.log(`🔌 WebSockets active & synced with origin: ${FRONTEND_URL}`);
  console.log(`⚙️  Environment mode: '${process.env.NODE_ENV || 'development'}'`);
  console.log('============================================================\n');
});
