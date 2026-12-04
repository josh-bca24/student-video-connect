<?php
session_start();

if (!isset($_SESSION['student_id'])) {
    header("Location: login.php");
    exit();
}

include "../config/database.php";

$sql = "SELECT id, full_name, username, is_online, last_seen
        FROM students
        ORDER BY is_online DESC, full_name ASC";

$result = mysqli_query($conn, $sql);
?>

<!DOCTYPE html>
<html>
<head>
    <title>Students</title>

    <meta http-equiv="refresh" content="5">
</head>
<body>

<h2>Student Availability</h2>

<table border="1" cellpadding="10">

<tr>
    <th>Student Name</th>
    <th>Username</th>
    <th>Status</th>
    <th>Last Seen</th>
</tr>

<?php while ($row = mysqli_fetch_assoc($result)) { ?>

<tr>
    <td>
        <?php echo htmlspecialchars($row['full_name']); ?>
    </td>

    <td>
        <?php echo htmlspecialchars($row['username']); ?>
    </td>

    <td>
        <?php if ($row['is_online'] == 1) { ?>
            <span style="color:green;">● Online</span>
        <?php } else { ?>
            <span style="color:red;">● Offline</span>
        <?php } ?>
    </td>

    <td>
        <?php
        echo $row['last_seen']
            ? htmlspecialchars($row['last_seen'])
            : "Never";
        ?>
    </td>
</tr>

<?php } ?>

</table>

<br>

<a href="dashboard.php">Back to Dashboard</a>

</body>
</html>