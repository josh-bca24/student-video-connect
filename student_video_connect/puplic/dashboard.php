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
    <title>Student Dashboard</title>
</head>
<body>

<h1>Welcome to Student Video Connect!</h1>

<h2>
    Hello, <?php echo htmlspecialchars($_SESSION['student_name']); ?>
</h2>

<p>You have successfully logged in.</p>

<a href="logout.php">Logout</a>
<a href="index.php">Start Video intraction</a>
<a href="chat.php">Enter chatbox</a>

</body>
</html>