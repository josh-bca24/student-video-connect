<?php
include "../config/database.php";

$message = "";

if (isset($_POST['register'])) {

    $name = trim($_POST['full_name']);
    $username = trim($_POST['username']);
    $email = trim($_POST['email']);
    $password = $_POST['password'];
    $confirm = $_POST['confirm_password'];

    if ($password !== $confirm) {

        $message = "Passwords do not match!";

    } else {

        $hashedPassword = password_hash($password, PASSWORD_DEFAULT);

        $sql = "INSERT INTO students
                (full_name, username, email, password_hash)
                VALUES (?, ?, ?, ?)";

        $stmt = mysqli_prepare($conn, $sql);

        mysqli_stmt_bind_param(
            $stmt,
            "ssss",
            $name,
            $username,
            $email,
            $hashedPassword
        );

        if (mysqli_stmt_execute($stmt)) {
            $message = "Registration successful!";
        } else {
            $message = "Username or email already exists!";
        }

        mysqli_stmt_close($stmt);
    }
}
?>

<!DOCTYPE html>
<html>
<head>
    <title>Student Registration</title>
</head>
<body>

<h2>Student Registration</h2>

<p><?php echo htmlspecialchars($message); ?></p>

<form method="POST">

    <input type="text" name="full_name"
           placeholder="Full Name" required>
    <br><br>

    <input type="text" name="username"
           placeholder="Username" required>
    <br><br>

    <input type="email" name="email"
           placeholder="Email" required>
    <br><br>

    <input type="password" name="password"
           placeholder="Password" required>
    <br><br>

    <input type="password" name="confirm_password"
           placeholder="Confirm Password" required>
    <br><br>

    <button type="submit" name="register">
        Register
    </button>

</form>
<a href="login.php">Login Here</a>
</body>
</html>