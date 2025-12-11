# Task 1.3: Convex CRUD Operations

**Objective:** Implement the backend Create, Read, Update, and Delete (CRUD) operations for agents and candidates using Convex queries and mutations.

This guide will show you how to create the necessary backend functions that will power the first two screens of our application: the "Add New Agent" screen and the "Candidates" screen.

---

### 1. File Structure for Convex Functions

As your application grows, it's good practice to organize your Convex functions into separate files based on their domain. For this project, we'll create two new files inside the `convex/` directory:

-   `convex/agents.ts`: Will contain all queries and mutations related to agents and job descriptions.
-   `convex/candidates.ts`: Will contain all queries related to candidates.

---

### 2. Implementing Candidate Queries

The "Candidates" screen needs to display a list of all candidates from our database. We'll implement a query to fetch this data.

Create the file `convex/candidates.ts` and add the following code:

```typescript
// convex/candidates.ts
import { query } from "./_generated/server";

/**
 * Gets all candidates from the database.
 * This query will be used to populate the "Candidates" screen.
 */
export const list = query({
  handler: async (ctx) => {
    // The .collect() method fetches all documents in the "candidates" table.
    const candidates = await ctx.db.query("candidates").collect();
    return candidates;
  },
});
```

#### Explanation:

*   **`import { query } from "./_generated/server"`**: This imports the `query` function from the auto-generated Convex server code.
*   **`export const list = query({...})`**: We define and export a query named `list`. On the frontend, we will be able to call this function as `api.candidates.list`.
*   **`handler: async (ctx) => { ... }`**: The `handler` function contains the core logic. It receives a context object `ctx` which provides access to the database (`ctx.db`).
*   **`ctx.db.query("candidates").collect()`**: This is the fundamental way to fetch multiple documents in Convex. `query("candidates")` specifies the table, and `collect()` executes the query and returns all matching documents as an array.

---

### 3. Implementing Agent Queries and Mutations

The "Add New Agent" screen requires two operations:
1.  A **query** to list existing agents (for the "Playground" screen later).
2.  A **mutation** to create a new agent along with its associated job description.

Create the file `convex/agents.ts` and add the following code:

```typescript
// convex/agents.ts
import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * Creates a new AI agent and its associated job description.
 * This is a single atomic transaction.
 */
export const create = mutation({
  // Define the arguments this mutation expects from the client
  args: {
    name: v.string(),
    voice: v.string(),
    jobTitle: v.string(),
    jobContent: v.string(),
  },
  handler: async (ctx, args) => {
    // Step 1: Create the job description document.
    const jobDescriptionId = await ctx.db.insert("job_descriptions", {
      title: args.jobTitle,
      content: args.jobContent,
    });

    // Step 2: Create the agent document, linking to the new job description.
    const agentId = await ctx.db.insert("agents", {
      name: args.name,
      voice: args.voice,
      jobDescriptionId: jobDescriptionId,
    });

    return { agentId };
  },
});

/**
 * Gets all agents from the database.
 * This will be used for the "Playground" screen to select an agent.
 */
export const list = query({
  handler: async (ctx) => {
    const agents = await ctx.db.query("agents").collect();
    return agents;
  },
});
```

#### Explanation:

*   **`import { mutation } from "./_generated/server"`**: We now also import the `mutation` function.
*   **`export const create = mutation({...})`**: This defines a mutation named `create`.
*   **`args: { ... }`**: This block defines the input parameters the mutation expects from the frontend. We use the `v` object (imported from `convex/values`) to validate the type of each argument. If the frontend sends arguments with the wrong type, Convex will automatically reject the request.
*   **Transactional Logic**: The `handler` function now takes `(ctx, args)`. Inside, we perform two `insert` operations. A key feature of Convex mutations is that they are **atomic**. If the second `insert` were to fail for any reason, the entire transaction would be rolled back, and the first `insert` (the job description) would be automatically removed. This guarantees your database remains in a consistent state.
*   **Return Value**: The mutation returns the `agentId` of the newly created agent, which can be useful on the frontend for redirection or state updates.
*   **`list` Query**: This is similar to the candidates query and will be used to populate a list of available agents in the UI.

---

### Verification

1.  **Check for Errors:** After saving both `convex/agents.ts` and `convex/candidates.ts`, the terminal running `npx convex dev` should detect the new files and update your backend functions. Check this terminal for any errors.
2.  **Run a Test Query (Optional but Recommended):** You can test your new queries directly from the **Functions** tab in your Convex Dashboard.
    *   Find the `candidates:list` function and click the "Run" button. It should return the two mock candidates you seeded earlier.
    *   Find the `agents:list` function and run it. It should return an empty array `[]` since we haven't created any agents yet.
3.  **Run a Test Mutation:**
    *   In the Convex Dashboard, find the `agents:create` mutation.
    *   Fill in the arguments form with some test data (e.g., name: "Test Agent", voice: "alloy", jobTitle: "Test Job", jobContent: "Test Content").
    *   Click "Run". It should succeed and return the new `agentId`.
    *   Now, if you re-run the `agents:list` query, it should return the new agent you just created.

This confirms that your backend CRUD logic is working correctly and is ready to be connected to the frontend UI.