# Untracked Files Analysis

This document explains the files currently untracked in the repository and the rationale for their existence or exclusion from version control.

## 🚀 New Implementation Files (Pending Commit)
These files were created during the modernization of the Admin Dashboard and the backend refactoring. They contain core application logic and should be added to Git before deployment.

### Frontend Components (`desktop-app/src/components/`)
*   **`GenericForm.tsx`**: A standardized, card-based form engine that automatically generates input fields based on model configurations. It replaces ad-hoc forms with a consistent premium design.
*   **`GenericTable.tsx`**: A unified data table component with styled headers, badges, and row hover effects. It provides a standard view for all data models.
*   **`Layout.tsx`**: The main application shell featuring the persistent dark-themed sidebar, navigation grouping, and the real-time backend connectivity status indicator.
*   **`ModelPage.tsx`**: The high-level page controller that orchestrates data fetching, error handling (with retry logic), and renders the form/table pair for each model.

### Backend Handlers & Services (`backend/src/`)
*   **`handlers/core.rs`, `recurring.rs`, `system.rs`, `training.rs`**: Modularized request handlers that split the previously monolithic API into logical domains (Organisation, Training, Recurring Programs, System Logs).
*   **`services/core.rs`, `recurring.rs`, `system.rs`, `training.rs`**: The business logic layer that interacts with the database. These files were created during the refactoring to separate API routing from data operations.

### Configuration
*   **`desktop-app/src/lib/api.ts`**: Centralized API client configuration. It defines the base URL and connection parameters used by the frontend to talk to the Axum server.

---

## 🔒 Automatically Ignored Files (via `.gitignore`)
These files are intentionally untracked to prevent sensitive data or large build artifacts from being uploaded to GitHub.

### 🗄️ Database Files
*   **`hify.db`**, **`hify.db-wal`**, **`hify.db-shm`**: SQLite database files.
    *   **Why**: These contain local runtime data and user-specific records. Uploading them would leak data and potentially cause merge conflicts.
*   **`*.db-journal`**: Temporary rollback journals used by SQLite.

### 📦 Dependencies & Build Artifacts
*   **`node_modules/`**: Frontend dependencies.
    *   **Why**: These are huge and can be recreated anytime using `npm install`.
*   **`target/`**: Rust compilation artifacts.
    *   **Why**: Machine-specific binary data that is regenerated during `cargo build`.
*   **`dist/`**: Final production bundles.

### 🛠️ Environment & Tooling
*   **`.env`**: Environment variables (secrets, API keys).
    *   **Why**: Security risk. Contains sensitive configuration like `JWT_SECRET`.
*   **`.gemini/`**: AI assistant metadata and logs.
    *   **Why**: Local context used by the coding assistant, not relevant to the application source.
