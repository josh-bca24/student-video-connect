<?php
session_start();

if (!isset($_SESSION['student_id'])) {
    header("Location: login.php");
    exit();
}
?>

<!DOCTYPE html>
<html>
<head>
    <title>Student Group Chat</title>
</head>
<body>

<h1>Student Group Chat</h1>

<h3>
    Welcome, <?php echo htmlspecialchars($_SESSION['student_name']); ?>
</h3>

<div>
    <h3>Create or Join a Chat Room</h3>

    <input type="text" id="chatRoomId"
           placeholder="Enter Custom Room ID">

    <button id="joinChatBtn">Join Room</button>
</div>

<hr>

<h3>Group Messages</h3>

<p id="chatStatus">Not connected to a room.</p>

<p id="chatMembers">0 members</p>

<div id="chatMessages"
     style="border:1px solid gray; height:300px;
            overflow-y:auto; padding:10px;">
</div>

<form id="chatForm">

    <input type="text" id="chatMessage"
           placeholder="Type your message..."
           disabled required>

    <button type="submit" id="sendBtn" disabled>
        Send
    </button>

</form>

<br>

<a href="dashboard.php">Back to Dashboard</a>

<script src="http://localhost:3000/socket.io/socket.io.js"></script>
<script src="chat.js.php"></script>
</body>
</html>