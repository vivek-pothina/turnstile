# Task 1.2: Convex Schema and Mock Data

**Objective:** Define the database schema for the application's core data models and prepare mock data for development.

This guide covers two parts: defining the tables and fields in `convex/schema.ts`, and creating a seeding script to populate the database with initial candidate data.

---

### Part 1: Defining the Database Schema

All Convex schemas are defined in a single file: `convex/schema.ts`. This file is the single source of truth for your database structure, enabling type-safety and data validation.

Based on the MVP requirements, we need four tables: `agents`, `candidates`, `interviews`, and `job_descriptions`.

Replace the contents of `convex/schema.ts` with the following code:

```typescript
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Table to store the AI agents created by the hiring manager
  agents: defineTable({
    name: v.string(),
    voice: v.string(), // This could be an identifier for an ElevenLabs voice
    jobDescriptionId: v.id("job_descriptions"),
  }),

  // Table to store job descriptions, linked to agents
  job_descriptions: defineTable({
    title: v.string(),
    content: v.string(), // The full text of the job description
  }),

  // Table to store candidate information
  candidates: defineTable({
    name: v.string(),
    email: v.string(),
    skills: v.array(v.string()),
    experience: v.array(
      v.object({
        company: v.string(),
        role: v.string(),
        years: v.number(),
      })
    ),
    about: v.string(),
    status: v.union(
      v.literal("Applied"),
      v.literal("Interviewing"),
      v.literal("Interviewed"),
      v.literal("Hired"),
      v.literal("Rejected")
    ),
    // Fields for the analysis report
    feedback: v.optional(v.string()),
    rating: v.optional(
      v.object({
        metric1: v.number(),
        metric2: v.number(),
        metric3: v.number(),
        metric4: v.number(),
        metric5: v.number(),
      })
    ),
  }).index("by_status", ["status"]), // Indexing by status for quick filtering

  // Table to store interview sessions and their transcripts
  interviews: defineTable({
    agentId: v.id("agents"),
    candidateId: v.id("candidates"),
    transcript: v.optional(v.string()), // The full interview transcript
    startTime: v.optional(v.number()),
    endTime: v.optional(v.number()),
  }),
});
```

#### Schema Explanation:

*   **`agents`**: Stores the configuration for each interview agent. It links to a `job_description`.
*   **`job_descriptions`**: A separate table for JDs allows us to reuse them or manage them independently.
*   **`candidates`**: This table holds all information about a candidate, including their profile (skills, experience), their current status in the pipeline, and the final analysis report (`feedback`, `rating`). We've added an index on the `status` field to make querying by status more efficient.
*   **`interviews`**: This links an `agent` and a `candidate` for a specific interview session. It will store the transcript and timestamps.
*   **Validation (`v`)**: We use Convex's built-in `v` object to define the type and shape of our data. This provides automatic validation and type safety on both the backend and frontend. For example, `v.string()` ensures a field is a string, and `v.optional()` marks a field as not required. `v.union()` allows for enum-like behavior for the `status` field.

**Verification:**
After saving the `convex/schema.ts` file, the terminal running `bunx convex dev` should update and show `Pushing a new schema...` followed by a confirmation. You can also open the [Convex Dashboard](https://dashboard.convex.dev) for your project to see the new tables listed in the "Schema" section.

---

### Part 2: Creating Mock Data

For development, we need to populate our `candidates` table with some initial data. The easiest way to do this is with a one-time "seeding" script.

1.  **Create a Mock Data File:**
    First, create a new file at `convex/lib/mock_data.ts` (you may need to create the `lib` directory). This file will export our raw data.

    ```typescript
    // convex/lib/mock_data.ts
    export const mockCandidates = [
      {
        name: "Theo Browne",
        email: "theo@example.com",
        skills: ["React", "TypeScript", "Next.js", "tRPC", "Vim"],
        experience: [
          { company: "Ping.gg", role: "CEO", years: 3 },
          { company: "Twitch", role: "Software Engineer", years: 4 },
        ],
        about: "Building the future of developer tools.",
        status: "Applied",
      },
      {
        name: "Primeagen",
        email: "prime@example.com",
        skills: ["Go", "Rust", "Neovim", "Performance Engineering"],
        experience: [
          { company: "Netflix", role: "Senior Software Engineer", years: 8 },
          { company: "FAANG", role: "Engineer", years: 5 },
        ],
        about: "Rust evangelist and performance enthusiast.",
        status: "Applied",
      },
    ];
    ```

2.  **Create a Seeding Mutation:**
    Now, create a new file `convex/seed.ts`. This file will define a Convex mutation that we can run from the command line to populate our database.

    ```typescript
    // convex/seed.ts
    import { mutation } from "./_generated/server";
    import { mockCandidates } from "./lib/mock_data";

    export const candidates = mutation({
      handler: async (ctx) => {
        // First, delete all existing candidates to avoid duplicates
        const existing = await ctx.db.query("candidates").collect();
        await Promise.all(existing.map((doc) => ctx.db.delete(doc._id)));

        // Then, insert the new mock data
        for (const candidate of mockCandidates) {
          await ctx.db.insert("candidates", candidate);
        }

        console.log(`Seeded ${mockCandidates.length} candidates.`);
      },
    });
    ```

3.  **Run the Seeding Mutation:**
    You can run this mutation directly from your terminal using the Convex CLI. This is a secure way to perform administrative database operations.

    ```bash
    bunx convex run seed:candidates
    ```

**Verification:**
After running the command, you should see the success message in your terminal. Go to your Convex Dashboard, navigate to the `candidates` table, and you will see the two new records for Theo and Primeagen.

This completes the backend data setup for the MVP.