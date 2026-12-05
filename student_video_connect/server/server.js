const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: [
            "http://localhost:800",
            "http://127.0.0.1:800"
        ],
        methods: ["GET", "POST"]
    }
});

// Maximum students in one video room
const MAX_VIDEO_MEMBERS = 4;

// Store recent group messages
const chatHistory = {};

app.get("/", (req, res) => {
    res.send("Student Video Connect Server Running!");
});

// Update group chat member count
function updateMemberCount(room) {
    const members = io.sockets.adapter.rooms.get(room);
    const count = members ? members.size : 0;

    io.to(room).emit("member-count", count);
}

// Remove one student from a video room
function leaveVideoRoom(socket) {

    const roomId = socket.data.videoRoom;

    if (!roomId) return;

    socket.to(roomId).emit("peer-left", {
        peerId: socket.id
    });

    socket.leave(roomId);
    socket.data.videoRoom = null;

    const members = io.sockets.adapter.rooms.get(roomId);
    const count = members ? members.size : 0;

    io.to(roomId).emit("video-member-count", count);
}

io.on("connection", (socket) => {

    console.log("Student connected:", socket.id);

    // JOIN VIDEO ROOM
    socket.on("join-room", (roomId) => {

        roomId = String(roomId || "").trim();

        if (!roomId || roomId.length > 50) {
            socket.emit("join-error", "Invalid room ID");
            return;
        }

        // Avoid joining the same room twice
        if (socket.data.videoRoom === roomId) {
            return;
        }

        // Leave previous video room
        if (socket.data.videoRoom) {
            leaveVideoRoom(socket);
        }

        const room = io.sockets.adapter.rooms.get(roomId);
        const count = room ? room.size : 0;

        if (count >= MAX_VIDEO_MEMBERS) {
            socket.emit("room-full");
            return;
        }

        // Get existing participants
        const existingPeers = room ? [...room] : [];

        socket.join(roomId);
        socket.data.videoRoom = roomId;

        // Tell the new student about existing students
        socket.emit("joined-room", {
            roomId: roomId,
            peers: existingPeers
        });

        // Tell existing students about the new student
        socket.to(roomId).emit("peer-joined", {
            peerId: socket.id
        });

        // Update video room member count
        const members = io.sockets.adapter.rooms.get(roomId);

        io.to(roomId).emit(
            "video-member-count",
            members ? members.size : 0
        );

        console.log(
            socket.id + " joined video room " + roomId
        );
    });

    // WEBRTC OFFER
    socket.on("offer", (data) => {

        const roomId = socket.data.videoRoom;

        if (!roomId || !data || !data.to || !data.offer) {
            return;
        }

        const target = io.sockets.sockets.get(data.to);

        if (target && target.data.videoRoom === roomId) {
            target.emit("offer", {
                from: socket.id,
                offer: data.offer
            });
        }
    });

    // WEBRTC ANSWER
    socket.on("answer", (data) => {

        const roomId = socket.data.videoRoom;

        if (!roomId || !data || !data.to || !data.answer) {
            return;
        }

        const target = io.sockets.sockets.get(data.to);

        if (target && target.data.videoRoom === roomId) {
            target.emit("answer", {
                from: socket.id,
                answer: data.answer
            });
        }
    });

    // ICE CANDIDATE
    socket.on("ice-candidate", (data) => {

        const roomId = socket.data.videoRoom;

        if (!roomId || !data || !data.to || !data.candidate) {
            return;
        }

        const target = io.sockets.sockets.get(data.to);

        if (target && target.data.videoRoom === roomId) {
            target.emit("ice-candidate", {
                from: socket.id,
                candidate: data.candidate
            });
        }
    });

    // END CALL - ONLY THIS STUDENT LEAVES
    socket.on("end-call", () => {
        leaveVideoRoom(socket);
    });

    // GROUP CHAT ROOM
    socket.on("join-chat-room", (data) => {

        if (!data) return;

        const roomId = String(data.roomId || "").trim();

        const studentName = String(data.studentName || "")
            .trim()
            .slice(0, 30);

        if (!roomId || roomId.length > 50 || !studentName) {
            socket.emit("chat-error", "Enter a valid room and name.");
            return;
        }

        if (socket.data.chatRoom) {

            const oldRoom = socket.data.chatRoom;

            socket.leave(oldRoom);
            updateMemberCount(oldRoom);
        }

        const chatRoom = "chat-" + roomId;

        socket.join(chatRoom);

        socket.data.chatRoom = chatRoom;
        socket.data.studentName = studentName;

        socket.emit(
            "chat-history",
            chatHistory[chatRoom] || []
        );

        updateMemberCount(chatRoom);

        socket.to(chatRoom).emit(
            "chat-notice",
            studentName + " joined the group."
        );
    });

    // SEND GROUP MESSAGE
    socket.on("chat-message", (message) => {

        const room = socket.data.chatRoom;
        const name = socket.data.studentName;

        if (!room || typeof message !== "string") {
            return;
        }

        const text = message.trim();

        if (!text || text.length > 1000) {
            return;
        }

        const newMessage = {
            name: name,
            message: text,
            time: new Date().toLocaleTimeString()
        };

        if (!chatHistory[room]) {
            chatHistory[room] = [];
        }

        chatHistory[room].push(newMessage);

        if (chatHistory[room].length > 100) {
            chatHistory[room].shift();
        }

        io.to(room).emit("chat-message", newMessage);
    });

    // STUDENT DISCONNECTION
    socket.on("disconnect", () => {

        if (socket.data.chatRoom) {

            const room = socket.data.chatRoom;

            socket.to(room).emit(
                "chat-notice",
                (socket.data.studentName || "A student") +
                " left the group."
            );

            setTimeout(() => updateMemberCount(room), 100);
        }

        if (socket.data.videoRoom) {

            const roomId = socket.data.videoRoom;

            socket.to(roomId).emit("peer-left", {
                peerId: socket.id
            });

            setTimeout(() => {

                const members =
                    io.sockets.adapter.rooms.get(roomId);

                io.to(roomId).emit(
                    "video-member-count",
                    members ? members.size : 0
                );

            }, 100);
        }

        console.log("Student disconnected:", socket.id);
    });

});

// START SERVER
server.listen(3000, () => {
    console.log("Server running at http://localhost:3000");
});