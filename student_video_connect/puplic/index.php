<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>Student Video Connect</title>

    <link rel="stylesheet" href="style.css">
</head>
<body>

<div class="container">

    <header>
        <h1>Student Video Connect</h1>
        <p>Connect and communicate with students</p>
    </header>

    <!-- STUDENT JOIN SECTION -->

    <section class="join-section">

        <input type="text" id="studentName"
               placeholder="Enter your name">

        <input type="text" id="roomId"
               placeholder="Enter room ID">

        <button id="joinBtn">Join Room</button>

    </section>

    <p id="status">Waiting to join a room...</p>

    <!-- VIDEO CALLING SECTION -->

    <h2 class="section-title">Video Calling</h2>

<section class="video-container" id="videoContainer">

    <div class="video-box">
        <h3>My Video</h3>
        <video id="localVideo"
               autoplay muted playsinline></video>
    </div>

    <div id="remoteVideos"></div>

</section>

<p id="videoMemberCount">0 students in video room</p>

    <!-- VIDEO CONTROLS -->

    <section class="controls">

        <button id="micBtn" disabled>Mic ON</button>

        <button id="cameraBtn" disabled>Camera ON</button>

        <button id="endBtn" disabled>End Call</button>

    </section>

    <!-- GROUP CHAT SECTION -->

    <section class="chat-section">

        <div class="chat-header">

            <h2>Student Group Chat</h2>

            <span id="memberCount">0 members</span>

        </div>

        <div id="messages">

            <p class="welcome">
                Welcome! Join a room to start group chatting.
            </p>

        </div>

        <form id="chatForm">

            <input type="text"
                   id="messageInput"
                   placeholder="Type your message..."
                   autocomplete="off"
                   disabled>

            <button type="submit"
                    id="sendBtn"
                    disabled>
                Send
            </button>

        </form>

    </section>

</div>

<script src="http://localhost:3000/socket.io/socket.io.js"></script>

<script src="script.js"></script>

</body>
</html>