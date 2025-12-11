# Task 4.2: Displaying Analysis Results on the Frontend

**Objective:** Create a dynamic page to display the detailed profile of a single candidate, including the feedback and ratings from their interview analysis.

This guide covers creating a dynamic route in Next.js, fetching a single document from Convex, and displaying the analysis results in a user-friendly way.

---

### 1. Add Required Shadcn/UI Components

We'll use the `Progress` component to visually display the rating scores.

```bash
npx shadcn-ui@latest add progress
```

---

### 2. Create the Dynamic Candidate Page

1.  **Create the Page File:**
    Next.js uses folder conventions for dynamic routes. Create a new folder structure and file at `src/app/candidates/[id]/page.tsx`. The `[id]` folder name tells Next.js that this is a dynamic segment.

2.  **Build the Candidate Detail Component:**
    Paste the following code into the new page file. This component will fetch and display the details for a single candidate based on the ID in the URL.

    ```tsx
    // src/app/candidates/[id]/page.tsx
    "use client";

    import { useQuery } from "convex/react";
    import { api } from "../../../../convex/_generated/api";
    import { Id } from "../../../../convex/_generated/dataModel";

    import { Badge } from "@/components/ui/badge";
    import {
      Card,
      CardContent,
      CardDescription,
      CardHeader,
      CardTitle,
    } from "@/components/ui/card";
    import { Progress } from "@/components/ui/progress";

    // This interface defines the props for our page component
    interface CandidatePageProps {
      params: {
        id: Id<"candidates">;
      };
    }

    export default function CandidatePage({ params }: CandidatePageProps) {
      // Fetch the specific candidate using the ID from the URL params
      const candidate = useQuery(api.candidates.get, { id: params.id });

      if (candidate === undefined) {
        return <div>Loading candidate details...</div>;
      }

      if (candidate === null) {
        return <div>Candidate not found.</div>;
      }

      return (
        <main className="flex min-h-screen flex-col items-center p-24">
          <Card className="w-full max-w-4xl">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                    <CardTitle>{candidate.name}</CardTitle>
                    <CardDescription>{candidate.email}</CardDescription>
                </div>
                <Badge variant="secondary">{candidate.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-6">
                {/* About and Skills Section */}
                <div className="grid gap-2">
                    <h3 className="font-semibold">About</h3>
                    <p className="text-sm text-muted-foreground">{candidate.about}</p>
                    <h3 className="font-semibold mt-4">Skills</h3>
                    <div className="flex flex-wrap gap-2">
                        {candidate.skills.map((skill, index) => (
                            <Badge key={index} variant="outline">{skill}</Badge>
                        ))}
                    </div>
                </div>

                {/* Experience Section */}
                <div className="grid gap-2">
                    <h3 className="font-semibold">Experience</h3>
                    {candidate.experience.map((exp, index) => (
                        <div key={index} className="text-sm">
                            <p className="font-medium">{exp.role} at {exp.company}</p>
                            <p className="text-muted-foreground">{exp.years} years</p>
                        </div>
                    ))}
                </div>

                {/* Interview Analysis Section - Conditionally Rendered */}
                {candidate.status === "Interviewed" && candidate.feedback && candidate.rating && (
                    <div className="grid gap-4 pt-4 border-t">
                        <h3 className="font-semibold text-lg">Interview Analysis</h3>
                        <div>
                            <h4 className="font-medium mb-2">Feedback Summary</h4>
                            <p className="text-sm text-muted-foreground italic">"{candidate.feedback}"</p>
                        </div>
                        <div>
                            <h4 className="font-medium mb-2">Performance Ratings</h4>
                            <div className="grid gap-3">
                                {Object.entries(candidate.rating).map(([metric, value]) => (
                                    <div key={metric} className="grid grid-cols-3 items-center gap-2">
                                        <span className="text-sm font-medium">{metric}</span>
                                        <Progress value={value * 20} className="col-span-2" /> 
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </CardContent>
          </Card>
        </main>
      );
    }
    ```

3.  **Update the Candidates List to Link to the Detail Page:**
    We need to make each row in our main candidates table a link to the corresponding detail page.

    Modify `src/app/candidates/page.tsx` to wrap each `TableRow` in a `<Link>` component.

    ```tsx
    // src/app/candidates/page.tsx (partial update)
    import Link from "next/link"; // Import Link
    // ... other imports

    // ... inside the component
    <TableBody>
      {candidates.map((candidate) => (
        <TableRow key={candidate._id} className="cursor-pointer hover:bg-muted/50">
          <Link href={`/candidates/${candidate._id}`} className="contents">
            <TableCell className="font-medium">{candidate.name}</TableCell>
            <TableCell>
              <Badge variant="outline">{candidate.status}</Badge>
            </TableCell>
            <TableCell>{candidate.email}</TableCell>
            <TableCell className="text-right">
              {candidate.skills.join(", ")}
            </TableCell>
          </Link>
        </TableRow>
      ))}
    </TableBody>
    ```

#### Code Explanation:

*   **Dynamic Route (`[id]`):** The folder `[id]` creates a dynamic segment in the URL. When a user visits `/candidates/xyz`, Next.js will render this page and pass `{ id: "xyz" }` as `params` to the component.
*   **`CandidatePageProps`**: We define an interface for our page props to get type safety on the `params` object. The `id` is typed as `Id<"candidates">` for full type-safety with Convex.
*   **Fetching Single Document**: `useQuery(api.candidates.get, { id: params.id })` calls our `get` query, passing the ID from the URL. This fetches just the one document we need for the page.
*   **Handling `null`**: It's possible the user navigates to an ID that doesn't exist. In this case, `useQuery` will return `null` after the initial load. We handle this by showing a "Candidate not found" message.
*   **Conditional Rendering**: The entire "Interview Analysis" section is wrapped in a conditional check: `candidate.status === "Interviewed" && candidate.feedback && candidate.rating`. This ensures that the analysis is only displayed if the interview has been completed and the analysis data exists.
*   **Displaying Ratings**: We use `Object.entries(candidate.rating)` to loop through the ratings object and display each metric. The `Progress` component from Shadcn/UI provides a nice visual for the score. We multiply the 1-5 rating by 20 to fit the 0-100 scale of the progress bar.
*   **Linking from the List**: We wrap the `TableRow` content in a `Link` component from `next/link`. The `href` is dynamically created using the `candidate._id`. We use `className="contents"` to make the `Link` not affect the table layout.

---

### Verification

1.  Run an interview with a candidate from the `/playground` page and stop it to trigger the analysis.
2.  Navigate to the `/candidates` page. You should see the candidate's status is now "Interviewed".
3.  Click on that candidate's row in the table.
4.  You should be taken to their detail page (e.g., `/candidates/123xyz`).
5.  Verify that you can see the candidate's basic information *and* the "Interview Analysis" section with the feedback summary and progress bars for the ratings.
6.  Navigate back to the `/candidates` page and click on a candidate who has *not* been interviewed. Their detail page should load correctly but should *not* show the "Interview Analysis" section.