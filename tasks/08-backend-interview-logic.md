# Task 3.2: Backend Interview Logic

**Objective:** Implement the core AI logic for the interview process using a Convex action that integrates with the Google Gemini API.

This guide details how to create a Convex `action` that takes the conversation context, generates a prompt for the Gemini LLM, and returns the AI agent's next response.

---

### 1. Install the Google AI SDK

First, add the official Google Generative AI SDK to your project's dependencies.

```bash
bun add @google/generative-ai
```

---

### 2. Store Your API Key Securely

Your Google AI API Key is a secret and must not be exposed in your frontend code. Store it securely in your Convex project's environment variables.

1.  Go to your project's dashboard on [Convex](https://dashboard.convex.dev).
2.  Navigate to the "Settings" tab.
3.  Under "Environment Variables", add a new variable named `GEMINI_API_KEY` and paste your API key as the value.

---

### 3. Create the AI Chat Action

We will create a new file, `convex/llm.ts`, to house the logic for communicating with the Gemini model. Because this function makes an external API call, it **must** be an `action`, not a `mutation` or `query`.

Create the file `convex/llm.ts` and add the following code:

```typescript
// convex/llm.ts
import { action } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";
import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize the Gemini client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export const chat = action({
  args: {
    agentId: v.id("agents"),
    candidateId: v.id("candidates"),
    messages: v.array(
      v.object({
        role: v.union(v.literal("user"), v.literal("assistant")),
        content: v.string(),
      })
    ),
  },
  handler: async (ctx, { agentId, candidateId, messages }) => {
    // Step 1: Fetch Agent and Candidate details for context
    const agent = await ctx.runQuery(api.agents.get, { id: agentId });
    const candidate = await ctx.runQuery(api.candidates.get, { id: candidateId });
    const jobDescription = await ctx.runQuery(api.job_descriptions.get, { id: agent.jobDescriptionId });

    if (!agent || !candidate || !jobDescription) {
      throw new Error("Agent, Candidate, or Job Description not found.");
    }

    // Step 2: Construct a detailed prompt for the LLM
    const systemPrompt = `
        You are ${agent.name}, a hiring agent for the role of ${jobDescription.title}.
        Your task is to conduct a technical screening of the candidate, ${candidate.name}.

        CANDIDATE'S RESUME:
        - Skills: ${candidate.skills.join(", ")}
        - Experience: ${candidate.experience
          .map((e) => `${e.role} at ${e.company} (${e.years} years)`)
          .join("; ")}
        - About: ${candidate.about}

        JOB DESCRIPTION:
        ${jobDescription.content}

        INSTRUCTIONS:
        - Your goal is to assess the candidate's technical skills and fit for the role.
        - Be skeptical but polite. Ask follow-up questions.
        - Keep your responses concise, like in a real conversation.
        - If the conversation history is empty, start by introducing yourself and the role, then ask your first question.
        - Otherwise, continue the conversation naturally based on the history provided below.
      `;

    // We structure the messages for the Gemini API
    const history = [
      ...messages.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.content }],
      })),
    ];

    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash-latest",
      systemInstruction: systemPrompt,
    });
    
    const result = await model.generateContent({
        contents: history,
    });

    const response = result.response;
    const text = response.text();

    return text;
  },
});

```

*Note: The code above assumes you have `get` queries in `agents.ts`, `candidates.ts`, and a new `job_descriptions.ts` file to fetch single documents by ID. You will need to add these.*

Add the following `get` queries:

**`convex/agents.ts`**
```typescript
// Add this query to convex/agents.ts
export const get = query({
    args: { id: v.id("agents") },
    handler: async (ctx, args) => {
        return await ctx.db.get(args.id);
    },
});
```

**`convex/candidates.ts`**
```typescript
// Add this query to convex/candidates.ts
export const get = query({
    args: { id: v.id("candidates") },
    handler: async (ctx, args) => {
        return await ctx.db.get(args.id);
    },
});
```

**`convex/job_descriptions.ts`** (New File)
```typescript
// convex/job_descriptions.ts
import { query } from "./_generated/server";
import { v } from "convex/values";

export const get = query({
    args: { id: v.id("job_descriptions") },
    handler: async (ctx, args) => {
        return await ctx.db.get(args.id);
    },
});
```

#### Code Explanation:

*   **`action` vs. `query`/`mutation`**: We use `action` because it's designed for side effects, such as calling third-party APIs (like Google Gemini).
*   **`ctx.runQuery`**: Actions cannot access `ctx.db` directly. Instead, they must call existing queries using `ctx.runQuery` to fetch data. This is a security and data consistency feature of Convex.
*   **Prompt Engineering**: The `systemPrompt` is crucial. It gives the LLM its persona, context (resume, JD), and instructions. This is where you can fine-tune the agent's behavior.
*   **History**: We format the `messages` array into the structure expected by the Gemini API (`role` and `parts`). This provides the conversation history to the model.
*   **`model.startChat`**: We use the conversational chat session to maintain context across turns.
*   **`sendMessage`**: We send the latest user message to continue the conversation.

---

### Verification

1.  **Deploy Functions:** Ensure the terminal running `bunx convex dev` has pushed the new `llm.ts` file and the updated `agents.ts` and `candidates.ts` files.
2.  **Test in Dashboard:**
    *   Go to the Convex Dashboard and find the `llm:chat` action.
    *   You will need to manually provide valid `agentId`, `candidateId`, and a sample `messages` array. You can get IDs from the `agents` and `candidates` tables in the dashboard.
    *   Example `messages` array: `[{"role": "user", "content": "Hello!"}]`
    *   Run the action. It should return a string containing the AI's first message. Check the logs for any errors related to the API key or the Gemini API call.

This completes the core AI logic on the backend. The next step is to connect this to the frontend UI.