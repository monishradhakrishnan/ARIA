require("dotenv").config();
const express   = require("express");
const cors      = require("cors");
const http      = require("http");
const { Server } = require("socket.io");
const connectDB = require("./config/db");

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, { cors: { origin: "*" } });

connectDB();
app.use(cors());
app.use(express.json());

app.use("/api/decision", require("./routes/decision"));
app.use("/api/override",  require("./routes/override"));
app.use("/api/trust",     require("./routes/trust"));
app.use("/api/chat",      require("./routes/chat"));

app.get("/", (req, res) => res.send("ARIA backend running"));

// Socket.io — Collab Room
const rooms = {};

io.on("connection", (socket) => {
  socket.on("join_room", ({ name, room }) => {
    socket.join(room);
    if (!rooms[room]) rooms[room] = { members: [], votes: {} };
    rooms[room].members.push({ name, id: socket.id });
    io.to(room).emit("room_update", rooms[room]);
  });

  socket.on("cast_vote", ({ name, vote, room }) => {
    if (rooms[room]) {
      rooms[room].votes[name] = vote;
      io.to(room).emit("room_update", rooms[room]);
    }
  });

  socket.on("disconnect", () => {
    Object.keys(rooms).forEach((room) => {
      rooms[room].members = rooms[room].members.filter((m) => m.id !== socket.id);
      io.to(room).emit("room_update", rooms[room]);
    });
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`ARIA running on port ${PORT}`));