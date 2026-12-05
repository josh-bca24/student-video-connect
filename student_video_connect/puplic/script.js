const socket = io("http://10.162.8.174:3000");

// HTML elements
const studentName = document.getElementById("studentName");
const roomId = document.getElementById("roomId");
const joinBtn = document.getElementById("joinBtn");
const status = document.getElementById("status");

const localVideo = document.getElementById("localVideo");
const remoteVideos = document.getElementById("remoteVideos");
const videoMemberCount = document.getElementById("videoMemberCount");

const micBtn = document.getElementById("micBtn");
const cameraBtn = document.getElementById("cameraBtn");
const endBtn = document.getElementById("endBtn");

// Chat elements
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const messages = document.getElementById("messages");
const sendBtn = document.getElementById("sendBtn");
const memberCount = document.getElementById("memberCount");

// WebRTC configuration
const servers = {
    iceServers: [
        {
            urls: "stun:stun.l.google.com:19302"
        }
    ]
};

// Group video variables
let localStream = null;
let videoRoomJoined = false;

const peerConnections = new Map();
const pendingCandidates = new Map();

// Join room
joinBtn.addEventListener("click", async () => {

    const name = studentName.value.trim();
    const room = roomId.value.trim();

    if (!name || !room) {
        alert("Enter your name and room ID.");
        return;
    }

    try {

        localStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true
        });

        localVideo.srcObject = localStream;

        status.textContent = "Joining video room...";

        joinBtn.disabled = true;
        micBtn.disabled = false;
        cameraBtn.disabled = false;
        endBtn.disabled = false;

        // Join chat room
        socket.emit("join-chat-room", {
            roomId: room,
            studentName: name
        });

        // Join video room
        socket.emit("join-room", room);

    } catch (error) {

        console.error(error);
        status.textContent = "Camera or microphone access failed.";
        alert("Allow camera and microphone permission.");

        stopLocalStream();
        joinBtn.disabled = false;
    }
});

// Create a separate video tile
function createVideoTile(peerId) {

    const box = document.createElement("div");
    box.className = "video-box";
    box.id = "video-box-" + peerId;

    const heading = document.createElement("h3");
    heading.textContent = "Student";

    const video = document.createElement("video");
    video.id = "video-" + peerId;
    video.autoplay = true;
    video.playsInline = true;

    box.appendChild(heading);
    box.appendChild(video);

    remoteVideos.appendChild(box);

    return video;
}

// Create connection for one participant
function createPeerConnection(peerId) {

    if (peerConnections.has(peerId)) {
        return peerConnections.get(peerId);
    }

    const pc = new RTCPeerConnection(servers);

    peerConnections.set(peerId, pc);

    localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream);
    });

    const remoteVideo = createVideoTile(peerId);

    pc.ontrack = event => {
        remoteVideo.srcObject = event.streams[0];
    };

    pc.onicecandidate = event => {

        if (event.candidate) {

            socket.emit("ice-candidate", {
                to: peerId,
                candidate: event.candidate
            });
        }
    };

    pc.onconnectionstatechange = () => {

        console.log(
            "Connection with",
            peerId,
            ":",
            pc.connectionState
        );
    };

    return pc;
}

// Flush queued ICE candidates
async function flushCandidates(peerId, pc) {

    const candidates = pendingCandidates.get(peerId) || [];

    for (const candidate of candidates) {

        try {
            await pc.addIceCandidate(candidate);
        } catch (error) {
            console.error("ICE candidate error:", error);
        }
    }

    pendingCandidates.delete(peerId);
}

// Create offer for an existing participant
async function createOffer(peerId) {

    try {

        const pc = createPeerConnection(peerId);

        const offer = await pc.createOffer();

        await pc.setLocalDescription(offer);

        socket.emit("offer", {
            to: peerId,
            offer: pc.localDescription
        });

    } catch (error) {
        console.error("Offer error:", error);
    }
}

// Receive existing participants when joining
socket.on("joined-room", async data => {

    videoRoomJoined = true;

    status.textContent = "Joined video room: " + data.roomId;

    for (const peerId of data.peers) {
        await createOffer(peerId);
    }
});

// A new participant has joined
socket.on("peer-joined", data => {

    console.log("New participant:", data.peerId);
});

// Receive offer
socket.on("offer", async data => {

    try {

        const peerId = data.from;

        const pc = createPeerConnection(peerId);

        await pc.setRemoteDescription(
            new RTCSessionDescription(data.offer)
        );

        await flushCandidates(peerId, pc);

        const answer = await pc.createAnswer();

        await pc.setLocalDescription(answer);

        socket.emit("answer", {
            to: peerId,
            answer: pc.localDescription
        });

    } catch (error) {
        console.error("Answer error:", error);
    }
});

// Receive answer
socket.on("answer", async data => {

    try {

        const pc = peerConnections.get(data.from);

        if (!pc) return;

        await pc.setRemoteDescription(
            new RTCSessionDescription(data.answer)
        );

        await flushCandidates(data.from, pc);

    } catch (error) {
        console.error("Remote answer error:", error);
    }
});

// Receive ICE candidate
socket.on("ice-candidate", async data => {

    const peerId = data.from;
    const pc = peerConnections.get(peerId);

    if (pc && pc.remoteDescription) {

        try {
            await pc.addIceCandidate(
                new RTCIceCandidate(data.candidate)
            );
        } catch (error) {
            console.error("ICE error:", error);
        }

    } else {

        if (!pendingCandidates.has(peerId)) {
            pendingCandidates.set(peerId, []);
        }

        pendingCandidates.get(peerId).push(
            new RTCIceCandidate(data.candidate)
        );
    }
});

// Remove a participant
function removePeer(peerId) {

    const pc = peerConnections.get(peerId);

    if (pc) {
        pc.close();
        peerConnections.delete(peerId);
    }

    pendingCandidates.delete(peerId);

    const box = document.getElementById(
        "video-box-" + peerId
    );

    if (box) {
        box.remove();
    }
}

socket.on("peer-left", data => {

    removePeer(data.peerId);

    status.textContent = "A student left the video room.";
});

// Video member count
socket.on("video-member-count", count => {

    videoMemberCount.textContent =
        count + " students in video room";
});

// Room full
socket.on("room-full", () => {

    status.textContent =
        "Video room is full. Maximum 4 students.";

    stopLocalStream();

    joinBtn.disabled = false;
    micBtn.disabled = true;
    cameraBtn.disabled = true;
    endBtn.disabled = true;
});

// Invalid room
socket.on("join-error", message => {

    status.textContent = message;

    stopLocalStream();

    joinBtn.disabled = false;
    micBtn.disabled = true;
    cameraBtn.disabled = true;
    endBtn.disabled = true;
});

// Stop local camera and microphone
function stopLocalStream() {

    if (localStream) {

        localStream.getTracks().forEach(track => {
            track.stop();
        });

        localStream = null;
    }

    localVideo.srcObject = null;
}

// End video call
function endVideoCall() {

    socket.emit("end-call");

    peerConnections.forEach(pc => {
        pc.close();
    });

    peerConnections.clear();
    pendingCandidates.clear();

    remoteVideos.innerHTML = "";

    stopLocalStream();

    videoRoomJoined = false;

    micBtn.disabled = true;
    cameraBtn.disabled = true;
    endBtn.disabled = true;
    joinBtn.disabled = false;

    status.textContent = "You left the video room.";
    videoMemberCount.textContent = "0 students in video room";
}

endBtn.addEventListener("click", endVideoCall);

// Microphone control
micBtn.addEventListener("click", () => {

    if (!localStream) return;

    const audioTrack = localStream.getAudioTracks()[0];

    if (audioTrack) {

        audioTrack.enabled = !audioTrack.enabled;

        micBtn.textContent =
            audioTrack.enabled ? "Mic ON" : "Mic OFF";
    }
});

// Camera control
cameraBtn.addEventListener("click", () => {

    if (!localStream) return;

    const videoTrack = localStream.getVideoTracks()[0];

    if (videoTrack) {

        videoTrack.enabled = !videoTrack.enabled;

        cameraBtn.textContent =
            videoTrack.enabled ? "Camera ON" : "Camera OFF";
    }
});

// ---------------- GROUP CHAT ----------------

// Chat connection status
socket.on("connect", () => {
    console.log("Connected to server:", socket.id);
});

socket.on("chat-history", history => {

    messages.innerHTML = "";

    history.forEach(message => {
        displayMessage(message);
    });
});

socket.on("chat-message", message => {
    displayMessage(message);
});

function displayMessage(data) {

    const messageElement = document.createElement("p");

    messageElement.textContent =
        data.name + ": " + data.message + " (" + data.time + ")";

    messages.appendChild(messageElement);

    messages.scrollTop = messages.scrollHeight;
}

chatForm.addEventListener("submit", event => {

    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message) return;

    socket.emit("chat-message", message);

    messageInput.value = "";
});

socket.on("member-count", count => {

    memberCount.textContent = count + " members";
});

socket.on("chat-notice", notice => {

    const noticeElement = document.createElement("p");

    noticeElement.textContent = notice;

    messages.appendChild(noticeElement);
});

socket.on("chat-error", message => {
    alert(message);
});