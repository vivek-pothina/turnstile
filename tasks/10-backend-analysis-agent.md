# Task 4.1: Backend Analysis Agent

**Objective:** Create a Convex workflow that automatically analyzes a completed interview transcript, generates a performance review using an LLM, and updates the candidate's profile in the database.

This guide details the creation of an "analysis agent" as a Convex `action`. This action will be triggered after an interview is completed.

---

### 1. The Analysis Action

We'll add a new `action` to our `convex/llm.ts` file. This action will orchestrate the analysis process.

Add the following code to `convex/llm.ts`:

```typescript
// convex/llm.ts (add this action)

export const analyze = action({
  args: {
    // We'll pass the full transcript and context to the action
    transcript: v.string(),
    agentId: v.id("agents"),
    candidateId: v.id("candidates"),
  },
  handler: async (ctx, { transcript, agentId, candidateId }) => {
    // Step 1: Fetch context (same as in the `chat` action)
    const agent = await ctx.runQuery(api.agents.get, { id: agentId });
    const candidate = await ctx.runQuery(api.candidates.get, { id: candidateId });
    const jobDescription = await ctx.runQuery(api.job_descriptions.get, { id: agent.jobDescriptionId });

    if (!agent || !candidate || !jobDescription) {
      throw new Error("Agent, Candidate, or Job Description not found for analysis.");
    }

    // Step 2: Engineer the prompt for analysis
    const analysisPrompt = `
      You are a senior engineering manager tasked with reviewing an interview transcript.
      Based on the job description, the candidate's resume, and the interview transcript provided below, please provide a structured analysis.

      JOB DESCRIPTION:
      Title: ${jobDescription.title}
      Content: ${jobDescription.content}

      CANDIDATE'S RESUME:
      Name: ${candidate.name}
      Skills: ${candidate.skills.join(", ")}
      Experience: ${candidate.experience.map((e) => `${e.role} at ${e.company} (${e.years} years)`).join("; ")}
      About: ${candidate.about}

      INTERVIEW TRANSCRIPT:
      ${transcript}

      INSTRUCTIONS:
      1.  Carefully review the entire transcript.
      2.  Evaluate the candidate's performance against the job requirements.
      3.  Provide a rating from 1 (poor) to 5 (excellent) for each of the following five metrics:
          - Technical Depth
          - Problem Solving
          - Communication
          - Enthusiasm
          - Role Fit
      4.  Write a concise (2-3 sentences) summary of your feedback.
      5.  You MUST return your response as a single, valid JSON object, with no other text before or after it.
          The JSON object should have two keys: "rating" (an object with the five metrics as keys and numbers as values) and "feedback" (a string).
          
      Example JSON output:
      {
        "rating": {
          "Technical Depth": 4,
          "Problem Solving": 5,
          "Communication": 3,
          "Enthusiasm": 5,
          "Role Fit": 4
        },
        "feedback": "The candidate demonstrated strong problem-solving skills and a deep understanding of the core technologies. Communication could be slightly more concise, but they are a strong fit for the role."
      }
    `;

    // Step 3: Call the Gemini API
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
    const result = await model.generateContent(analysisPrompt);
    const responseText = result.response.text();

    // Step 4: Parse the JSON response and update the database
    try {
      // Clean the response to ensure it's valid JSON
      const cleanedJsonString = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
      const analysisResult = JSON.parse(cleanedJsonString);

      // Call a mutation to update the candidate's document
      await ctx.runMutation(api.candidates.updateAnalysis, {
        candidateId: candidateId,
        rating: analysisResult.rating,
        feedback: analysisResult.feedback,
      });

      return "Analysis complete and candidate updated.";

    } catch (error) {
      console.error("Failed to parse LLM response or update database:", error);
      console.error("LLM Response was:", responseText);
      throw new Error("Failed to process interview analysis. The LLM response was not valid JSON.");
    }
  },
});
```

---

### 2. The Database Update Mutation

The `analyze` action needs to call a `mutation` to update the database. Actions cannot write to the database directly.

Add the following mutation to `convex/candidates.ts`:

```typescript
// convex/candidates.ts (add this mutation)

export const updateAnalysis = mutation({
  args: {
    candidateId: v.id("candidates"),
    rating: v.object({
      "Technical Depth": v.number(),
      "Problem Solving": v.number(),
      "Communication": v.number(),
      "Enthusiasm": v.number(),
      "Role Fit": v.number(),
    }),
    feedback: v.string(),
  },
  handler: async (ctx, { candidateId, rating, feedback }) => {
    await ctx.db.patch(candidateId, {
      status: "Interviewed",
      rating: rating,
      feedback: feedback,
    });
  },
});
```

#### Explanation:

*   **Prompt Engineering for JSON Output**: The prompt explicitly instructs the LLM to return a JSON object. This is a powerful technique for getting structured data from language models.
*   **Response Parsing and Cleaning**: We wrap the `JSON.parse` call in a `try...catch` block. We also clean the string to remove common markdown formatting like ` ```json ` that LLMs sometimes add. **Warning:** This parsing is simple and might fail if the LLM's output format changes. For production, consider using a more robust JSON extraction method (e.g., regular expressions) or a library designed for cleaning LLM output.
*   **`ctx.runMutation`**: The action uses `ctx.runMutation` to call the `updateAnalysis` mutation, passing the parsed data. This ensures that the database write operation is transactional and secure.
*   **`db.patch`**: The mutation uses `db.patch` instead of `db.insert` or `db.replace`. `patch` is used to update specific fields of an existing document without overwriting the entire document.

---

### 3. Triggering the Analysis

Finally, we need to trigger this analysis action when an interview ends. Update the `stopInterviewFlow` function in your `PlaygroundPage` component (`src/app/playground/page.tsx`).

```tsx
// In src/app/playground/page.tsx

// You'll need to get a reference to the action at the top of your component
const runAnalysis = useAction(api.llm.analyze);

const stopInterviewFlow = async () => {
    stopRecording();
    audioContextRef.current?.close().then(() => audioContextRef.current = null);
    
    // Trigger the analysis
    if (selection.agentId && selection.candidateId && transcript.length > 0) {
      // Create a single string from the transcript array
      const transcriptText = transcript
        .map((msg) => `${msg.role}: ${msg.content}`)
        .join("\n");
        
      try {
        await runAnalysis({
          transcript: transcriptText,
          agentId: selection.agentId,
          candidateId: selection.candidateId,
        });
        alert("Interview stopped and analysis is complete!");
      } catch (error) {
        console.error("Analysis failed:", error);
        alert("Interview analysis failed. Check the console for details.");
      }
    }

    // Reset the UI
    setInterviewStarted(false);
  };
```

---


### Verification

1.  **Run an Interview:** Go to the `/playground`, start an interview, and have a short conversation with the agent.
2.  **Stop the Interview:** Click the "Stop Interview" button.
3.  **Check the Dashboard:**
    *   An alert should confirm the analysis is complete.
    *   Go to your Convex Dashboard and navigate to the `candidates` table.
    *   Find the candidate you just interviewed. Their `status` should now be "Interviewed", and the `feedback` and `rating` fields should be populated with the analysis from Gemini.
4.  **Check the Logs:** If something goes wrong, check the function logs for the `llm:analyze` action in the Convex Dashboard for any errors.
