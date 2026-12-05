<?php
session_start();

include "../config/database.php";

$message = "";

if (isset($_POST['login'])) {

    $username = trim($_POST['username']);
    $password = $_POST['password'];

    $sql = "SELECT * FROM students WHERE username = ?";

    $stmt = mysqli_prepare($conn, $sql);
    mysqli_stmt_bind_param($stmt, "s", $username);
    mysqli_stmt_execute($stmt);

    $result = mysqli_stmt_get_result($stmt);
    $student = mysqli_fetch_assoc($result);

    if ($student && password_verify($password, $student['password_hash'])) {

        // Update online status
        $update = mysqli_prepare(
            $conn,
            "UPDATE students
             SET is_online = 1, last_seen = NOW()
             WHERE id = ?"
        );

        mysqli_stmt_bind_param($update, "i", $student['id']);
        mysqli_stmt_execute($update);
        mysqli_stmt_close($update);

        // Create student session
        session_regenerate_id(true);

        $_SESSION['student_id'] = $student['id'];
        $_SESSION['student_name'] = $student['full_name'];
        $_SESSION['username'] = $student['username'];

        header("Location: dashboard.php");
        exit();

    } else {
        $message = "Invalid username or password!";
    }

    mysqli_stmt_close($stmt);
}
?>

<!DOCTYPE html>
<html>
<head>
    <title>Student Login</title>
</head>
<body>

<h2>Student Login</h2>

<p><?php echo htmlspecialchars($message); ?></p>

<form method="POST">

    <input type="text" name="username"
           placeholder="Enter Username" required>
    <br><br>

    <input type="password" name="password"
           placeholder="Enter Password" required>
    <br><br>

    <button type="submit" name="login">Login</button>

</form>

<a href="register.php">Register Here</a>

</body>
</html>