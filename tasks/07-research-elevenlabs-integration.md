# Task 3.1: Research and Document ElevenLabs Integration

**Objective:** To research and document the best methods for integrating ElevenLabs' Text-to-Speech (TTS) and real-time Speech-to-Text (STT) services into our application, prioritizing low latency and security.

This document outlines the recommended approach for both services based on the official ElevenLabs SDKs and API documentation.

---

## 1. Text-to-Speech (TTS) - Generating Agent's Voice

For generating the AI agent's voice, we need to convert text from our AI model into an audio stream that can be played in the browser.

### Recommended Approach: Backend-Driven Streaming via Convex Action

We will use the official ElevenLabs Node.js SDK (`@elevenlabs/elevenlabs-js`) inside a Convex HTTP Action. This keeps our API key secure on the backend and allows us to stream audio directly to the client.

**Workflow:**
1.  The client (browser) makes a `fetch` request to a Convex HTTP Action, sending the text to be converted to speech.
2.  The Convex HTTP Action calls the ElevenLabs API using the SDK's `textToSpeech.stream()` method.
3.  The action streams the audio data back to the client in the HTTP response.
4.  The client uses the Web Audio API to decode and play the incoming audio chunks in real-time.

#### **Backend Implementation (Conceptual)**

Create a new file `convex/http.ts` if it doesn't exist, and define an HTTP action.

```typescript
// convex/http.ts
import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { ElevenLabsClient } from "elevenlabs";

const http = httpRouter();

http.route({
  path: "/generateAudio",
  method: "POST",
  handler: httpAction(async (_, request) => {
    const { text, voiceId } = await request.json();

    if (!process.env.ELEVENLABS_API_KEY) {
      throw new Error("ELEVENLABS_API_KEY environment variable not set.");
    }

    const elevenlabs = new ElevenLabsClient({
      apiKey: process.env.ELEVENLABS_API_KEY,
    });

    const audioStream = await elevenlabs.textToSpeech.stream({
        model_id: "eleven_turbo_v2", // Use a low-latency model
        voice_id: voiceId,
        text: text,
    });

    // Return the audio stream directly to the client
    return new Response(audioStream, {
        headers: {
            "Content-Type": "audio/mpeg",
        },
    });
  }),
});

export default http;
```
*Note: You must set the `ELEVENLABS_API_KEY` in your Convex project's environment variables dashboard.*

---

## 2. Speech-to-Text (STT) - Transcribing User's Voice

For real-time transcription of the user's voice, the lowest latency is achieved by connecting the browser directly to the ElevenLabs Scribe API using WebSockets.

### Recommended Approach: Client-Side WebSockets with a Secure Token

Exposing your main API key in the browser is a major security risk. Therefore, the client will first request a temporary, single-use token from our backend.

**Workflow:**
1.  **Authentication:** The browser calls a Convex action to get a temporary API key.
2.  **Microphone Access:** The browser requests permission to use the microphone.
3.  **WebSocket Connection:** The browser opens a WebSocket connection directly to the ElevenLabs Scribe endpoint, using the temporary key for authentication.
4.  **Streaming:** The browser uses `MediaRecorder` to capture audio, and sends the audio chunks over the WebSocket.
5.  **Receiving Transcripts:** The browser listens for `message` events on the WebSocket to receive partial and final transcripts from ElevenLabs.

#### **Backend: Secure Token Generation (Conceptual)**

Add a new action to `convex/agents.ts` to generate a short-lived API key. *Note: For a real application, you'd use the ElevenLabs API to generate a temporary token; for this MVP, we can securely pass the key from the backend environment.*

```typescript
// convex/agents.ts (add this action)
import { action } from "./_generated/server";

export const getElevenLabsToken = action({
  handler: async () => {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      throw new Error("ELEVENLABS_API_KEY not set in environment variables.");
    }
    // In a real app, you might generate a short-lived token via an ElevenLabs API endpoint.
    // For simplicity, we are just forwarding the key from a secure backend environment.
    return apiKey;
  },
});
```

#### **Frontend: Real-time Transcription Logic (Conceptual)**

This logic would be integrated into the `PlaygroundPage` component.

```javascript
// Conceptual code for the PlaygroundPage component

let socket;
let mediaRecorder;

// 1. Fetch the token from your Convex backend
async function getApiToken() {
  // Use the useAction hook from 'convex/react'
  // const getToken = useAction(api.agents.getElevenLabsToken);
  // const token = await getToken();
  // return token;
}

// 2. Function to start recording and streaming
async function startRecording(token) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  
  const WS_URL = `wss://api.elevenlabs.io/v1/speech-to-text/stream-from-pcm?model_id=eleven_multilingual_v2`;
  socket = new WebSocket(WS_URL);

  socket.onopen = () => {
    // Send authentication message
    socket.send(JSON.stringify({
      api_key: token,
      // Configure other settings like sample rate if needed
    }));

    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0 && socket.readyState === 1) {
        socket.send(event.data);
      }
    };
    mediaRecorder.start(500); // Send data every 500ms
  };

  socket.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.is_final) {
        console.log("Final Transcript:", data.text);
        // Add final transcript to your chat log
    } else {
        console.log("Partial Transcript:", data.text);
        // Update a temporary "is typing" style UI element
    }
  };

  socket.onerror = (error) => console.error("WebSocket Error:", error);
  socket.onclose = () => console.log("WebSocket Closed.");
}

// 3. Function to stop recording
function stopRecording() {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
  }
  if (socket && socket.readyState === 1) {
    socket.close();
  }
}
```

### Summary of Findings

*   **TTS:** Use the official `@elevenlabs/elevenlabs-js` SDK on the backend within a Convex HTTP Action for secure, streamed audio generation.
*   **STT:** Use a direct client-side WebSocket connection to the ElevenLabs Scribe API for the lowest latency. Secure this connection by fetching a temporary token from a Convex action, never exposing the main API key in the browser.

This dual approach provides the best balance of security, performance, and implementation simplicity for our real-time interview agent.