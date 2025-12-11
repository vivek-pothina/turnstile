# Task 2.2: Build the 'Candidates' List UI

**Objective:** Create a page that displays a list of all candidates from the Convex database in a clean, readable table, leveraging the real-time capabilities of Convex.

This guide will walk you through adding the necessary Shadcn/UI components and building the React component that subscribes to our `candidates:list` query.

---

### 1. Add Required Shadcn/UI Components

For displaying the candidates, a table is the most appropriate format. We'll also use badges to make the candidate's status stand out. Run the following command to add these components to your project:

```bash
bun x shadcn-ui@latest add table badge
```

This will add `table.tsx` and `badge.tsx` to your `src/components/ui/` directory.

---

### 2. Create the 'Candidates' Page

1.  **Create the Page File:**
    Create a new page for our list at `src/app/candidates/page.tsx`.

2.  **Build the Candidates List Component:**
    Paste the following code into the new page file. This component fetches and displays the list of candidates.

    ```tsx
    // src/app/candidates/page.tsx
    "use client";

    import { useQuery } from "convex/react";
    import { api } from "../../../convex/_generated/api";

    import { Badge } from "@/components/ui/badge";
    import {
      Table,
      TableBody,
      TableCell,
      TableHead,
      TableHeader,
      TableRow,
    } from "@/components/ui/table";
    import {
      Card,
      CardContent,
      CardDescription,
      CardHeader,
      CardTitle,
    } from "@/components/ui/card";

    export default function CandidatesPage() {
      // Subscribe to the 'list' query from our backend
      const candidates = useQuery(api.candidates.list);

      // useQuery returns `undefined` on the initial load.
      // We can show a loading skeleton or a message.
      if (candidates === undefined) {
        return (
          <main className="flex min-h-screen flex-col items-center p-24">
            <p>Loading candidates...</p>
          </main>
        );
      }

      return (
        <main className="flex min-h-screen flex-col items-center p-24">
          <Card className="w-full max-w-4xl">
            <CardHeader>
              <CardTitle>Candidates</CardTitle>
              <CardDescription>
                A list of all candidates in the pipeline.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[200px]">Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead className="text-right">Skills</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {candidates.map((candidate) => (
                    <TableRow key={candidate._id}>
                      <TableCell className="font-medium">{candidate.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{candidate.status}</Badge>
                      </TableCell>
                      <TableCell>{candidate.email}</TableCell>
                      <TableCell className="text-right">
                        {candidate.skills.join(", ")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </main>
      );
    }
    ```

#### Code Explanation:

*   **`"use client"`**: This is a Client Component because it uses hooks to fetch and display dynamic, real-time data.
*   **`useQuery(api.candidates.list)`**: This is the core of Convex's real-time functionality.
    *   This hook subscribes your component to the `candidates:list` query you created in the backend.
    *   It handles all the complexity of data fetching, caching, and real-time updates.
    *   When the data in the `candidates` table changes on the backend (e.g., a candidate's status is updated), Convex will automatically push the changes to your component, triggering a re-render with the new data. You don't need to manually refetch.
*   **Handling Loading State**:
    *   On the very first render, `useQuery` doesn't have the data yet, so it returns `undefined`.
    *   It is a standard pattern to check for this `undefined` state and show a loading message or a skeleton UI.
    *   Once the data is fetched, the hook will return the array of candidates, and your component will re-render to show the full table.
*   **Rendering the Data**:
    *   We use the `Table` and `Badge` components from Shadcn/UI to create a well-formatted display.
    *   We `map` over the `candidates` array to render a `TableRow` for each candidate document returned from the query.
    *   Each `TableRow` must have a unique `key` prop, for which we use the `_id` field that Convex automatically adds to every document.

---

### Verification

1.  Start your development server with `bun dev`.
2.  Navigate to `http://localhost:3000/candidates` in your browser.
3.  First, you should briefly see the "Loading candidates..." message.
4.  Then, a table should appear, displaying the two mock candidates ("Theo Browne" and "Primeagen") that you seeded into your database in the previous step.
5.  **To test the real-time functionality (Optional):**
    *   Keep the `/candidates` page open in your browser.
    *   Go to your Convex Dashboard, open the `candidates` table, and manually edit one of the records (e.g., change Theo's status from "Applied" to "Interviewing").
    *   As soon as you save the change in the dashboard, you should see the status instantly update on your web page without a page refresh. This demonstrates the power of `useQuery`.

This completes the UI for displaying the list of candidates.