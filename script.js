async function validateForm() {
    const submitButton = document.querySelector("#regId button[type='submit']");
    const status = document.getElementById("status");
    const userData = {
        firstName: document.getElementById("firstName").value.trim(),
        lastName: document.getElementById("lastName").value.trim(),
        email: document.getElementById("emailId").value.trim(),
        password: document.getElementById("password").value
    };

    if (Object.values(userData).some((value) => value.length === 0)) {
        status.textContent = "Please complete all fields.";
        status.className = "error";
        return false;
    }

    if (userData.password.length < 6) {
        status.textContent = "Password must be at least 6 characters.";
        status.className = "error";
        return false;
    }

    console.log("Submitted user data:", userData);

    submitButton.disabled = true;
    status.textContent = "Registering...";
    status.className = "";

    try {
        const response = await fetch("http://localhost:3000/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(userData)
        });

        const result = await response.json().catch(() => ({
            message: "The server returned an invalid response."
        }));

        if (!response.ok) {
            status.textContent = result.message || "Registration failed.";
            status.className = "error";
            return false;
        }

        status.textContent = result.message || "User registered successfully.";
        status.className = "success";
        document.getElementById("regId").reset();
        await getUsers();
    } catch (_error) {
        status.textContent = "Could not connect to the server.";
        status.className = "error";
    } finally {
        submitButton.disabled = false;
    }

    return false;
}

const userTableState = {
    users: [],
    search: "",
    sortField: "id",
    sortDirection: "asc",
    page: 1,
    pageSize: 10
};

async function getUsers() {
    const usersStatus = document.getElementById("usersStatus");
    const userCount = document.getElementById("userCount");
    const refreshButton = document.getElementById("refreshUsers");

    if (usersStatus) {
        usersStatus.textContent = "Loading users...";
        usersStatus.className = "";
    }
    if (userCount) {
        userCount.textContent = "Loading users...";
    }
    if (refreshButton) {
        refreshButton.disabled = true;
    }

    try {
        const response = await fetch("http://localhost:3000/users");
        const users = await response.json().catch(() => []);

        if (!response.ok) {
            throw new Error(users.message || "Could not retrieve users.");
        }

        userTableState.users = users;
        userTableState.page = 1;
        if (usersStatus) {
            usersStatus.textContent = "";
        }
        applyUserFilters();
    } catch (error) {
        if (usersStatus) {
            usersStatus.textContent = error.message || "Could not connect to the server.";
            usersStatus.className = "error";
        }
        if (userCount) {
            userCount.textContent = "Unavailable";
        }
    } finally {
        if (refreshButton) {
            refreshButton.disabled = false;
        }
    }
}

function getFilteredUsers() {
    const search = userTableState.search.toLowerCase();
    const filtered = userTableState.users.filter((user) =>
        `${user.id} ${user.firstName} ${user.lastName} ${user.email}`
            .toLowerCase()
            .includes(search)
    );

    return filtered.sort((a, b) => {
        const field = userTableState.sortField;
        let comparison;

        if (field === "id") {
            comparison = Number(a.id) - Number(b.id);
        } else {
            comparison = String(a[field] || "").localeCompare(
                String(b[field] || ""),
                undefined,
                { sensitivity: "base", numeric: true }
            );
        }

        return userTableState.sortDirection === "asc" ? comparison : -comparison;
    });
}

function applyUserFilters() {
    const tableBody = document.getElementById("usersTableBody");
    const userCount = document.getElementById("userCount");
    const totalUsers = document.getElementById("totalUsers");
    const visibleUsers = document.getElementById("visibleUsers");
    const currentPage = document.getElementById("currentPage");
    const pageInfo = document.getElementById("pageInfo");
    const previousPage = document.getElementById("previousPage");
    const nextPage = document.getElementById("nextPage");
    if (!tableBody) {
        return;
    }

    const filtered = getFilteredUsers();
    const totalPages = Math.max(1, Math.ceil(filtered.length / userTableState.pageSize));
    userTableState.page = Math.min(userTableState.page, totalPages);

    const start = (userTableState.page - 1) * userTableState.pageSize;
    const pageUsers = filtered.slice(start, start + userTableState.pageSize);

    tableBody.replaceChildren();

    if (pageUsers.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 4;
        cell.className = "empty-state";
        cell.textContent = userTableState.users.length === 0
            ? "No registered users yet."
            : "No users match your search.";
        row.appendChild(cell);
        tableBody.appendChild(row);
    } else {
        pageUsers.forEach((user) => {
            const row = document.createElement("tr");
            const name = `${user.firstName} ${user.lastName}`;
            const initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase();

            const idCell = document.createElement("td");
            idCell.textContent = `#${user.id}`;

            const nameCell = document.createElement("td");
            const userCell = document.createElement("div");
            userCell.className = "user-cell";
            const avatar = document.createElement("span");
            avatar.className = "avatar";
            avatar.textContent = initials;
            const nameText = document.createElement("strong");
            nameText.textContent = name;
            userCell.append(avatar, nameText);
            nameCell.appendChild(userCell);

            const emailCell = document.createElement("td");
            const emailLink = document.createElement("a");
            emailLink.className = "email-link";
            emailLink.href = `mailto:${user.email}`;
            emailLink.textContent = user.email;
            emailCell.appendChild(emailLink);

            const actionCell = document.createElement("td");
            const viewButton = document.createElement("button");
            viewButton.className = "view-button";
            viewButton.type = "button";
            viewButton.dataset.userId = user.id;
            viewButton.textContent = "View";
            actionCell.appendChild(viewButton);

            row.append(idCell, nameCell, emailCell, actionCell);
            tableBody.appendChild(row);
        });
    }

    tableBody.querySelectorAll("[data-user-id]").forEach((button) => {
        button.addEventListener("click", () => openUserModal(Number(button.dataset.userId)));
    });

    if (userCount) {
        userCount.textContent = `${filtered.length} of ${userTableState.users.length} users`;
    }
    if (totalUsers) totalUsers.textContent = userTableState.users.length;
    if (visibleUsers) visibleUsers.textContent = filtered.length;
    if (currentPage) currentPage.textContent = `${userTableState.page} / ${totalPages}`;
    if (pageInfo) {
        pageInfo.textContent = filtered.length === 0
            ? "0 results"
            : `${start + 1}-${Math.min(start + userTableState.pageSize, filtered.length)} of ${filtered.length}`;
    }
    if (previousPage) previousPage.disabled = userTableState.page <= 1;
    if (nextPage) nextPage.disabled = userTableState.page >= totalPages;

    document.querySelectorAll("[data-sort]").forEach((button) => {
        button.classList.toggle("active", button.dataset.sort === userTableState.sortField);
        button.classList.toggle("desc",
            button.dataset.sort === userTableState.sortField &&
            userTableState.sortDirection === "desc"
        );
    });
}

function openUserModal(id) {
    const user = userTableState.users.find((item) => Number(item.id) === id);
    if (!user) return;

    document.getElementById("modalName").textContent = `${user.firstName} ${user.lastName}`;
    document.getElementById("modalId").textContent = `#${user.id}`;
    document.getElementById("modalFullName").textContent = `${user.firstName} ${user.lastName}`;
    document.getElementById("modalEmail").textContent = user.email;
    document.getElementById("userModal").classList.add("open");
}

function exportUsersCsv() {
    const users = getFilteredUsers();
    if (users.length === 0) return;

    const rows = [
        ["ID", "First Name", "Last Name", "Email"],
        ...users.map((user) => [user.id, user.firstName, user.lastName, user.email])
    ];
    const csv = rows.map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
    ).join("\n");

    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = "registered-users.csv";
    link.click();
    URL.revokeObjectURL(link.href);
}

window.addEventListener("DOMContentLoaded", () => {
    getUsers();

    const searchInput = document.getElementById("userSearch");
    const clearSearch = document.getElementById("clearSearch");
    const refreshButton = document.getElementById("refreshUsers");
    const pageSize = document.getElementById("pageSize");

    if (searchInput) {
        searchInput.addEventListener("input", () => {
            userTableState.search = searchInput.value.trim();
            userTableState.page = 1;
            clearSearch.classList.toggle("visible", userTableState.search.length > 0);
            applyUserFilters();
        });
    }
    if (clearSearch) {
        clearSearch.addEventListener("click", () => {
            searchInput.value = "";
            userTableState.search = "";
            clearSearch.classList.remove("visible");
            applyUserFilters();
            searchInput.focus();
        });
    }
    if (refreshButton) refreshButton.addEventListener("click", getUsers);
    if (pageSize) {
        pageSize.addEventListener("change", () => {
            userTableState.pageSize = Number(pageSize.value);
            userTableState.page = 1;
            applyUserFilters();
        });
    }
    document.getElementById("previousPage").addEventListener("click", () => {
        userTableState.page -= 1;
        applyUserFilters();
    });
    document.getElementById("nextPage").addEventListener("click", () => {
        userTableState.page += 1;
        applyUserFilters();
    });
    document.getElementById("exportUsers").addEventListener("click", exportUsersCsv);

    document.querySelectorAll("[data-sort]").forEach((button) => {
        button.addEventListener("click", () => {
            const field = button.dataset.sort;
            if (userTableState.sortField === field) {
                userTableState.sortDirection =
                    userTableState.sortDirection === "asc" ? "desc" : "asc";
            } else {
                userTableState.sortField = field;
                userTableState.sortDirection = "asc";
            }
            userTableState.page = 1;
            applyUserFilters();
        });
    });

    const modal = document.getElementById("userModal");
    const closeModal = document.getElementById("closeModal");
    closeModal.addEventListener("click", () => modal.classList.remove("open"));
    modal.addEventListener("click", (event) => {
        if (event.target === modal) modal.classList.remove("open");
    });
});
