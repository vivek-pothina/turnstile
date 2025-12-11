# Task 2.3: Build the Interview 'Playground' UI

**Objective:** Create the user interface for the interview playground, where a hiring manager can select an agent and a candidate, and then see the main interview screen.

This guide focuses on building the UI structure for the playground. We will fetch the necessary data for selection, build the selection controls, and lay out the screen for the interview itself. The actual real-time logic for the microphone and AI responses will be connected in a later task.

---

### 1. Add Required Shadcn/UI Components

The playground requires dropdowns for selecting the agent and candidate. We'll use the `Select` component from Shadcn/UI.

```bash
bun x shadcn-ui@latest add select
```

This will add the `select.tsx` file to your `src/components/ui/` directory.

---

### 2. Create the 'Playground' Page

1.  **Create the Page File:**
    Create a new page at `src/app/playground/page.tsx`.

2.  **Build the Playground Component:**
    Paste the following code into the new page file. This component manages the state of the playground, from initial configuration to the active interview screen.

    ```tsx
    // src/app/playground/page.tsx
    "use client";

    import { useState } from "react";
    import { useQuery } from "convex/react";
    import { api } from "../../../convex/_generated/api";
    import { Id } from "../../../convex/_generated/dataModel";

    import { Button } from "@/components/ui/button";
    import {
      Card,
      CardContent,
      CardDescription,
      CardHeader,
      CardTitle,
    } from "@/components/ui/card";
    import {
      Select,
      SelectContent,
      SelectItem,
      SelectTrigger,
      SelectValue,
    } from "@/components/ui/select";
    import { Label } from "@/components/ui/label";

    // A type for our form state
    type PlaygroundState = {
      agentId: Id<"agents"> | null;
      candidateId: Id<"candidates"> | null;
    };

    export default function PlaygroundPage() {
      const [interviewStarted, setInterviewStarted] = useState(false);
      const [selection, setSelection] = useState<PlaygroundState>({
        agentId: null,
        candidateId: null,
      });

      // Fetch all available agents and candidates
      const allAgents = useQuery(api.agents.list);
      const allCandidates = useQuery(api.candidates.list);

      const handleStartInterview = () => {
        if (!selection.agentId || !selection.candidateId) {
          alert("Please select an agent and a candidate.");
          return;
        }
        setInterviewStarted(true);
      };

      const handleStopInterview = () => {
        setInterviewStarted(false);
        // In the future, this will also trigger the analysis agent
        alert("Interview stopped. Analysis would run now.");
      };

      // Configuration Screen JSX
      if (!interviewStarted) {
        return (
          <main className="flex min-h-screen flex-col items-center p-24">
            <Card className="w-full max-w-2xl">
              <CardHeader>
                <CardTitle>Interview Playground</CardTitle>
                <CardDescription>
                  Select an agent and a candidate to start a mock interview.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid gap-2">
                  <Label>Select Agent</Label>
                  <Select
                    onValueChange={(value) =>
                      setSelection({ ...selection, agentId: value as Id<"agents"> })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select an interview agent..." />
                    </SelectTrigger>
                    <SelectContent>
                      {allAgents?.map((agent) => (
                        <SelectItem key={agent._id} value={agent._id}>
                          {agent.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label>Select Candidate</Label>
                  <Select
                    onValueChange={(value) =>
                      setSelection({ ...selection, candidateId: value as Id<"candidates"> })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a candidate..." />
                    </SelectTrigger>
                    <SelectContent>
                      {allCandidates?.map((candidate) => (
                        <SelectItem key={candidate._id} value={candidate._id}>
                          {candidate.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleStartInterview} className="w-full">
                  Start Interview
                </Button>
              </CardContent>
            </Card>
          </main>
        );
      }

      // Interview Screen JSX
      return (
        <main className="flex min-h-screen flex-col items-center justify-center p-24">
          <Card className="w-full max-w-4xl h-[70vh] flex flex-col">
            <CardHeader>
                <CardTitle>Interview in Progress</CardTitle>
                <CardDescription>
                    Agent: {allAgents?.find(a => a._id === selection.agentId)?.name || '...'} <br/>
                    Candidate: {allCandidates?.find(c => c._id === selection.candidateId)?.name || '...'}
                </CardDescription>
            </CardHeader>
            <CardContent className="flex-grow">
                {/* This is where the chat/transcript will go */}
                <div className="w-full h-full border rounded-lg p-4 bg-muted/40">
                    <p className="text-center text-muted-foreground">
                        Chat interface will be implemented here.
                    </p>
                </div>
            </CardContent>
            <div className="flex items-center justify-center p-6 gap-4">
                <Button size="lg" className="bg-green-500 hover:bg-green-600">
                    {/* Placeholder for microphone logic */}
                    Mic On
                </Button>
                <Button size="lg" variant="destructive" onClick={handleStopInterview}>
                    Stop Interview
                </Button>
            </div>
          </Card>
        </main>
      );
    }
    ```

#### Code Explanation:

*   **Fetching Data for Dropdowns**: We use `useQuery` twice to fetch both the list of agents and the list of candidates. Convex automatically batches these requests.
*   **Managing UI State**:
    *   We use a boolean state `interviewStarted` to switch between the two main views: the configuration form and the active interview screen.
    *   A `selection` state object holds the `_id` of the chosen agent and candidate.
*   **`Select` Component**:
    *   We use the Shadcn/UI `Select` component to create the dropdowns.
    *   We map over the data returned by our `useQuery` hooks to populate the `SelectItem` options in each dropdown.
    *   The `onValueChange` callback updates our `selection` state with the chosen ID. We need to cast the `value` to an `Id` type for type safety.
*   **Conditional Rendering**: The component uses an `if (!interviewStarted)` block to decide which view to render. This is a standard and effective way to handle multi-step user interfaces in React.
*   **Placeholder Buttons**: The "Mic On" and "Stop Interview" buttons currently have simple `onClick` handlers. The `handleStopInterview` function shows an alert and resets the state. These will be wired up to the real-time audio and analysis logic in subsequent tasks.

---

### Verification

1.  Start your development server with `bun dev`.
2.  Navigate to `http://localhost:3000/playground` in your browser.
3.  You should see the "Interview Playground" configuration card.
4.  **Test the dropdowns:**
    *   Click on the "Select Agent" dropdown. It should be populated with the agent(s) you created earlier. If it's empty, go to `/agents/new` and create one.
    *   Click on the "Select Candidate" dropdown. It should be populated with the two mock candidates.
5.  **Test starting the interview:**
    *   Select an agent and a candidate.
    *   Click the "Start Interview" button.
    *   The view should change to the "Interview in Progress" screen, showing the names of the selected agent and candidate.
6.  **Test stopping the interview:**
    *   Click the "Stop Interview" button.
    *   You should see an alert, and the UI should return to the configuration screen.

This completes the structural UI for the playground. We now have a solid foundation to build the real-time features upon.