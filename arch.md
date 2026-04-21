# Hify - Architecture Overview

Hify is a training management and tracking application designed for an airline company. It manages sub-departments, personnel (including ATEs), and various types of training courses (common, specific, recurring).

To meet the security and accessibility requirements—where an Admin needs full control via a secure local interface, and sub-department managers need read-only or limited access over the local network (LAN)—the application employs a **Dual-Client, Dual-Listener Hybrid Architecture** using Rust, Tauri, Axum, and React.

## System Diagram

```text
                      [ Admin Machine ]
+-----------------------------------------------------------+
|                                                           |
|  +-------------------+        +------------------------+  |
|  | 🖥️ Tauri Desktop |        | 🦀 Rust Backend (Core) |  |
|  |   (Admin UI)      |=======>|   (hify-core crate)    |  |
|  | React/Vite        |  reqs  |                        |  |
|  +-------------------+        |  [ Admin Listener ]    |  |
|                               |  127.0.0.1:3001 (CRUD) |  |
|                               +-----------+------------+  |
|                                           |               |
|                                           v               |
|                                     [( SQLite )]          |
|                                     hify.db               |
|                                           ^               |
|                                           |               |
|                               +-----------+------------+  |
|                               |  [ Public Listener ]   |  |
|                               |  0.0.0.0:3000 (Read)   |  |
+-------------------------------+-----------+------------+--+
                                            ^
                                            | requests over LAN
                                            |
                      [ Sub-department Manager Machine ]
+-----------------------------------------------------------+
|  +-------------------+                                    |
|  | 🌐 Web Browser   |                                    |
|  | (frontend-browser)|                                    |
|  | React/Vite        |                                    |
|  +-------------------+                                    |
+-----------------------------------------------------------+
```

## Directory Structure & Components

The project is structured as a **Cargo Workspace** combining the core backend and the Tauri desktop application.

### 1. `backend/` (The Core Engine - `hify-core`)
This is a Rust library crate powering the entire application logic. It uses **Axum** for HTTP routing and **SQLx** for type-safe SQLite database interactions. 

**Dual-Listener Security Model:**
To physically secure admin operations from network intrusion, `hify-core` concurrently runs two separate Axum servers on different network interfaces:
*   **Admin Server (`127.0.0.1:3001`):** Bound strictly to `localhost`. It provides full CRUD operations (Create, Update, Delete) for personnel, departments, and budgets. It is entirely unreachable from outside the admin's machine.
*   **Public Server (`0.0.0.0:3000`):** Bound to all network interfaces, allowing access over the local network. It is assigned a restricted, read-only router that strips out any destructive endpoints.

### 2. `desktop-app/` (The Admin Interface)
This is a **Tauri** desktop application used exclusively by the Admin.
*   **Frontend (`desktop-app/src`):** A React/Vite application containing the full suite of administrative UI components, forms, and budget reallocation tools. It makes API calls directly to `http://127.0.0.1:3001`.
*   **Backend (`desktop-app/src-tauri`):** A Rust binary that imports the `hify-core` library. When the Admin launches the application, Tauri automatically spins up the `hify-core` Axum servers in a background Tokio thread before displaying the React UI window.

### 3. `frontend-browser/` (The Sub-department Interface)
A separate React/Vite application designed for sub-department managers. 
*   **Security by Omission:** It physically lacks the administrative UI components and logic. 
*   **Network:** It connects to the Admin's machine over the LAN via `http://<admin-ip>:3000`. If a malicious user attempts to forge a destructive API call (e.g., `DELETE /api/departments/1`), the public Axum listener will simply reject it with a `404 Not Found`, as the route does not exist on that interface.

## Data Layer
*   **Database:** SQLite (`hify.db`)
*   **Reasoning:** Highly portable, requires zero background service installation for the Admin, and easily handles the concurrency requirements of a single Admin and a handful of local sub-department managers reading data.
*   **Connection:** Managed via SQLx connection pooling, with `create_if_missing(true)` to automatically initialize the local `.db` file on the first run. WAL (Write-Ahead Logging) is enabled for better concurrent read/write performance.

## Execution Flow
1.  Admin opens the `hify-desktop` application.
2.  Tauri's Rust backend (`src-tauri/src/lib.rs`) invokes `hify_core::start_server()`.
3.  `hify-core` ensures the SQLite database exists and runs pending migrations.
4.  `hify-core` binds the `0.0.0.0:3000` (Public) and `127.0.0.1:3001` (Admin) listeners.
5.  Tauri renders the `desktop-app` React frontend in a native OS window.
6.  Sub-department managers open their browsers and navigate to the Admin's IP on port 3000 to access the `frontend-browser` interface.
