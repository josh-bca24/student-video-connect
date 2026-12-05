<?php
header("Content-Type: application/javascript");

session_start();

if (!isset($_SESSION['student_id'])) {
    http_response_code(403);
    exit;
}
?>

const socket = io("http://localhost:3000");

const studentName = <?php
echo json_encode($_SESSION['student_name']);
?>;



// HTML elements
const roomInput = document.getElementById("chatRoomId");
const joinBtn = document.getElementById("joinChatBtn");
const status = document.getElementById("chatStatus");
const members = document.getElementById("chatMembers");
const messages = document.getElementById("chatMessages");

const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("chatMessage");
const sendBtn = document.getElementById("sendBtn");

let joined = false;

// Server connection
socket.on("connect", () => {
    status.textContent = "Server connected. Join a room.";
});

socket.on("connect_error", () => {
    status.textContent = "Cannot connect to chat server.";
});

// Join chat room
joinBtn.addEventListener("click", () => {

    const roomId = roomInput.value.trim();

    if (!roomId) {
        alert("Please enter a room ID.");
        return;
    }

    socket.emit("join-chat-room", {
        roomId: roomId,
        studentName: studentName
    });
});

// Successful room join
socket.on("chat-history", (history) => {

    joined = true;

    roomInput.disabled = true;
    joinBtn.disabled = true;

    messageInput.disabled = false;
    sendBtn.disabled = false;

    messages.innerHTML = "";

    history.forEach(message => {
        displayMessage(message);
    });

    status.textContent = "Joined group chat successfully!";
});

// Chat errors
socket.on("chat-error", (error) => {
    alert(error);
});

// Display messages
function displayMessage(data) {

    const box = document.createElement("div");

    const name = document.createElement("strong");
    name.textContent = data.name;

    const message = document.createElement("p");
    message.textContent = data.message;

    const time = document.createElement("small");
    time.textContent = data.time;

    box.appendChild(name);
    box.appendChild(message);
    box.appendChild(time);

    box.style.borderBottom = "1px solid #ddd";
    box.style.padding = "8px";

    messages.appendChild(box);

    messages.scrollTop = messages.scrollHeight;
}

// Receive messages
socket.on("chat-message", (data) => {
    displayMessage(data);
});

// Send messages
chatForm.addEventListener("submit", (event) => {

    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message || !joined) return;

    socket.emit("chat-message", message);

    messageInput.value = "";
});

// Member count
socket.on("member-count", (count) => {

    members.textContent = count + " members";

});

// Join and leave notifications
socket.on("chat-notice", (notice) => {

    const noticeBox = document.createElement("p");

    noticeBox.textContent = notice;
    noticeBox.style.textAlign = "center";

    messages.appendChild(noticeBox);

    messages.scrollTop = messages.scrollHeight;
});