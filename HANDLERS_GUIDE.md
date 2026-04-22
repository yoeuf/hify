# Backend Handlers & API Flow Guide

This document explains how the Hify backend processes requests from the desktop application, using the `core` module as a primary example.

## 🏗️ The Architecture Flow
When you interact with a page (e.g., "Years"), the following sequence occurs:

1.  **Desktop App (Frontend)**: React Query triggers a fetch via the `api` client.
2.  **Axum (Backend Router)**: Matches the URL (e.g., `GET /api/years`) and routes it to a specific **Handler**.
3.  **Handler**: Extracts the state (Database pool) and payload, then calls the **Service**.
4.  **Service**: Executes the SQL query against the SQLite database using `sqlx`.
5.  **Response**: The data flows back up as JSON to the frontend.

---

## 🛠️ The Handler Implementation (`crud_handlers!`)
Most handlers in this project are generated using a macro to ensure consistency.

### Example: `backend/src/handlers/core.rs`
```rust
macro_rules! crud_handlers {
    ($name:ident, $model:ty, $list_fn:ident, $create_fn:ident, $update_fn:ident, $delete_fn:ident) => {
        // 1. LIST (GET /api/resource)
        pub async fn $list_fn(State(state): State<AppState>) -> impl IntoResponse {
            match services::core::$list_fn(&state.pool).await {
                Ok(items) => (StatusCode::OK, Json(items)).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        
        // 2. CREATE (POST /api/resource)
        pub async fn $create_fn(State(state): State<AppState>, Json(payload): Json<$model>) -> impl IntoResponse {
            match services::core::$create_fn(&state.pool, payload).await {
                Ok(item) => (StatusCode::CREATED, Json(item)).into_response(),
                Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
            }
        }
        // ... update and delete follow same pattern
    };
}

// Generating handlers for the 'Year' model
crud_handlers!(Year, Year, list_years, create_year, update_year, delete_year);
```

### Why use Handlers?
*   **Abstraction**: They handle HTTP-specific logic (status codes, JSON serialization, path extraction) so the services can focus strictly on data.
*   **State Management**: They inject the `AppState` (containing the SQLx pool) into the logic.

---

## 🖥️ Desktop App Integration (The Call)
The frontend uses a standardized API client to talk to these handlers.

### 1. The API Client (`packages/shared/src/api/index.ts`)
The client maps the resources to the backend routes:
```typescript
// Definitions in shared package
export function createApiClient(config: ApiClientConfig) {
  return {
    years: {
      list: () => fetch(`${baseUrl}/api/years`).then(res => res.json()),
      create: (data) => fetch(`${baseUrl}/api/years`, { method: 'POST', body: JSON.stringify(data) }),
    }
  }
}
```

### 2. The React Component (`desktop-app/src/components/ModelPage.tsx`)
We use `useQuery` from TanStack Query to call the handler:
```tsx
// Inside ModelPage component
const { data, isLoading, error } = useQuery({
  queryKey: [resource], // e.g., ['years']
  queryFn: () => api.years.list(), // Triggers the GET /api/years call
});
```

## 🔄 Summary Example: Deleting a Year
1.  **User** clicks "Delete" on the Years table.
2.  **Frontend** calls `api.years.delete(id)`.
3.  **Backend Router** receives `DELETE /api/years/5`.
4.  **`delete_year` Handler** extracts the `id` (5) from the path.
5.  **`services::core::delete_year`** executes `DELETE FROM years WHERE id = 5`.
6.  **Handler** returns `StatusCode::NO_CONTENT` (204) to the frontend.
7.  **Frontend** invalidates the query cache and the table automatically refreshes.
