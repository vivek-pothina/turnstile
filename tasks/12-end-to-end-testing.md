# Task 5.1: End-to-End MVP Testing

**Objective:** To perform a complete, manual end-to-end test of the application to ensure all features of the MVP are working together correctly.

This guide provides a step-by-step test plan that walks through the entire user journey, from creating an agent to viewing the final interview analysis.

---

### Prerequisites

1.  **Running Application:** Ensure both your Next.js frontend (`bun dev`) and Convex backend (`bunx convex dev`) are running in separate terminals.
2.  **API Keys:** Make sure your `GEMINI_API_KEY` and `ELEVENLABS_API_KEY` are correctly set in your Convex project's environment variables.
3.  **Clean State (Recommended):** To start fresh, you can clear all data from your tables in the Convex Dashboard.

---

### Test Case 1: Initial Setup and Seeding

This test verifies that the initial data can be loaded into the database.

1.  **Action:** In your terminal, run the database seeding command.
    ```bash
    bunx convex run seed:candidates
    ```
2.  **Expected Outcome:** The terminal should show a success message: `Seeded 2 candidates.`
3.  **Verification:**
    *   Go to the Convex Dashboard.
    *   Navigate to the `candidates` table.
    *   **Verify:** You see two candidates, "Theo Browne" and "Primeagen", with the status "Applied".

---

### Test Case 2: Agent Creation

This test verifies that a hiring manager can create a new interview agent.

1.  **Action:** In your browser, navigate to `http://localhost:3000/agents/new`.
2.  **Action:** Fill out the "Create New Agent" form with the following details:
    *   **Agent Name:** `Senior Frontend Engineer Interviewer`
    *   **Voice:** `alloy` (or any valid ElevenLabs voice name)
    *   **Job Title:** `Senior Frontend Engineer`
    *   **Job Description:** `Seeking a senior frontend engineer with deep expertise in React, TypeScript, and modern web technologies.`
3.  **Action:** Click the "Create Agent" button.
4.  **Expected Outcome:** An alert should appear saying "Agent created successfully!". The form fields should clear.
5.  **Verification:**
    *   Go to the Convex Dashboard.
    *   **Verify:** There is one new document in the `agents` table and one new document in the `job_descriptions` table with the information you provided.

---

### Test Case 3: The Full Interview Loop

This is the main test case, covering the entire interactive flow.

1.  **Action:** Navigate to `http://localhost:3000/playground`.
2.  **Action:** Select the following from the dropdowns:
    *   **Agent:** `Senior Frontend Engineer Interviewer`
    *   **Candidate:** `Theo Browne`
3.  **Action:** Click "Start Interview".
4.  **Expected Outcome:** The UI should switch to the "Interview in Progress" view. The agent's name and candidate's name should be displayed. You should hear the agent's voice delivering its first line of dialogue, which should also appear in the chat log.
5.  **Verification:**
    *   **Verify:** The agent's greeting is audible and visible.

6.  **Action:** Click the "Mic On" button. The browser may ask for microphone permission; grant it.
7.  **Action:** Speak a response into your microphone, for example: `"Hello, thanks for having me. I'm excited to be here."`
8.  **Expected Outcome:** The "Mic On" button should change to "Mic Off" while you are speaking. After you finish, it should revert to "Mic On". Your spoken words should appear in the chat log, followed by the agent's text and spoken response.
9.  **Verification:**
    *   **Verify:** The conversation flows turn-by-turn. You speak, your text appears, the agent responds with text, and you hear the agent's voice.
    *   **Verify:** The chat log in the UI correctly shows the history of the conversation.

10. **Action:** After a few turns of conversation, click the **"Stop Interview"** button.
11. **Expected Outcome:** An alert should appear: "Interview stopped and analysis is complete!". The UI should return to the playground's configuration screen.
12. **Verification:**
    *   Go to the Convex Dashboard and view the `candidates` table.
    *   Find the "Theo Browne" document.
    *   **Verify:** The `status` field is now `"Interviewed"`.
    *   **Verify:** The `feedback` field contains a string of text.
    *   **Verify:** The `rating` object is populated with five key-value pairs of metrics and numbers.

---

### Test Case 4: Viewing the Analysis

This test verifies that the analysis generated in the previous step is displayed correctly.

1.  **Action:** Navigate to `http://localhost:3000/candidates`.
2.  **Action:** In the table, find the row for "Theo Browne".
3.  **Verification:**
    *   **Verify:** The status for "Theo Browne" is shown as "Interviewed" in the list.

4.  **Action:** Click on the "Theo Browne" row.
5.  **Expected Outcome:** You should be navigated to the dynamic candidate detail page (`/candidates/...`).
6.  **Verification:**
    *   **Verify:** All of the candidate's base information (name, email, skills, etc.) is displayed.
    *   **Verify:** The "Interview Analysis" section is visible.
    *   **Verify:** The feedback summary text is displayed.
    *   **Verify:** There are five progress bars showing the ratings for the different metrics.

---

### What's Next?

If all of these test cases pass, you have successfully built the MVP for ScreenAgent.ai! This serves as a strong foundation. Here are some potential next steps to build upon it:

*   **UI Polish:** Add loading spinners and more descriptive feedback instead of using `alert()`.
*   **Error Handling:** Implement more robust error handling on the frontend (e.g., if a WebSocket connection fails or an API call returns an error).
*   **Authentication:** Replace the placeholder `ConvexProvider` with a real authentication provider like Clerk (`ConvexProviderWithClerk`) to create a secure, multi-user application.
*   **Real-time UI Updates:** Notice how the candidate page updates automatically after the analysis is complete. You can extend this real-time functionality to other parts of the app, like the main candidates list, to show status changes without a manual refresh.
*   **Advanced Agentic Behavior:** Implement more complex agent workflows, such as having the agent decide when to end the interview or what topics to dig into based on the conversation.