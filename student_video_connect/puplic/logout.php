<?php
session_start();

include "../config/database.php";

if (isset($_SESSION['student_id'])) {

    $id = $_SESSION['student_id'];

    $sql = "UPDATE students
            SET is_online = 0, last_seen = NOW()
            WHERE id = ?";

    $stmt = mysqli_prepare($conn, $sql);

    mysqli_stmt_bind_param($stmt, "i", $id);

    mysqli_stmt_execute($stmt);

    mysqli_stmt_close($stmt);
}

session_unset();
session_destroy();

header("Location: login.php");
exit();
?>