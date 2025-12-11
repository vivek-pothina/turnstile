# Task 3.3: Frontend Playground Integration

**Objective:** Integrate the real-time Speech-to-Text (STT) and Text-to-Speech (TTS) functionalities into the Playground UI, creating a complete, interactive interview loop.

This is the most complex part of the MVP, bringing together the UI, the real-time audio services, and our backend AI logic. We will be updating the `PlaygroundPage` component to handle the full conversation flow.

**Important Prerequisite:** This guide assumes you have implemented the `http.ts` file from `07-research-elevenlabs-integration.md` and it is correctly serving audio from the `/generateAudio` path via your Convex backend. Without this backend endpoint, the Text-to-Speech functionality will fail.

---

### 1. State Management & Hooks

We need to expand our component's state and hooks to manage the conversation.

```tsx
// At the top of your PlaygroundPage component:
const [interviewStarted, setInterviewStarted] = useState(false);
const [selection, setSelection] = useState<PlaygroundState>({ agentId: null, candidateId: null });
const [isRecording, setIsRecording] = useState(false);
const [isPlaying, setIsPlaying] = useState(false);
const [transcript, setTranscript] = useState<{ role: "user" | "assistant"; content: string }[]>([]);

const allAgents = useQuery(api.agents.list);
const allCandidates = useQuery(api.candidates.list);
const getElevenLabsToken = useAction(api.agents.getElevenLabsToken);
const generateAgentResponse = useAction(api.llm.chat);

const socketRef = useRef<WebSocket | null>(null);
const mediaRecorderRef = useRef<MediaRecorder | null>(null);
const audioContextRef = useRef<AudioContext | null>(null);
```

-   **State Variables**: `isRecording`, `isPlaying`, and `transcript` are added to track the live state of the interview.
-   **Convex Hooks**: We add `useAction` for `getElevenLabsToken` and `generateAgentResponse`.
-   **Refs**: `useRef` is used to hold non-reactive instances of the WebSocket, MediaRecorder, and AudioContext to prevent them from being re-created on every render.

---

### 2. Full `PlaygroundPage` Component Code

Replace the entire content of `src/app/playground/page.tsx` with the following comprehensive code. This version includes the refactored audio playback logic and all necessary state management.

```tsx
// src/app/playground/page.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { useQuery, useAction } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";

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
import { ScrollArea } from "@/components/ui/scroll-area";


type PlaygroundState = {
  agentId: Id<"agents"> | null;
  candidateId: Id<"candidates"> | null;
};

// Main Component
export default function PlaygroundPage() {
    const [interviewStarted, setInterviewStarted] = useState(false);
    const [selection, setSelection] = useState<PlaygroundState>({ agentId: null, candidateId: null });
    const [isRecording, setIsRecording] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [transcript, setTranscript] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
    
    const allAgents = useQuery(api.agents.list);
    const allCandidates = useQuery(api.candidates.list);
    const getElevenLabsToken = useAction(api.agents.getElevenLabsToken);
    const generateAgentResponse = useAction(api.llm.chat);
  
    const socketRef = useRef<WebSocket | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);

    // Reusable function to play audio from a text string
    const playAudio = async (text: string) => {
        if (!selection.agentId) return;
        setIsPlaying(true);
        try {
            const agentData = allAgents?.find(a => a._id === selection.agentId);
            const response = await fetch('/api/generateAudio', { // This requires the HTTP route to be implemented
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: text, voiceId: agentData?.voice }),
            });
    
            if (!response.ok || !response.body) {
                throw new Error('Failed to generate audio');
            }
            
            if (!audioContextRef.current) {
                audioContextRef.current = new AudioContext();
            }
            const audioContext = audioContextRef.current;
            const source = audioContext.createBufferSource();
            // Note: This buffers the whole audio file. For production, a true streaming implementation 
            // using the Web Audio API would be more memory-efficient.
            const audioBuffer = await audioContext.decodeAudioData(await response.arrayBuffer());
            source.buffer = audioBuffer;
            source.connect(audioContext.destination);
            source.start(0);
            source.onended = () => {
                setIsPlaying(false);
            };
        } catch (error) {
            console.error("Error playing audio:", error);
            setIsPlaying(false);
        }
    };
  
    // Function to get agent's response and trigger audio playback
    const handleAgentResponse = async (userMessage: string) => {
      if (!selection.agentId || !selection.candidateId) return;
  
      const newTranscript = [...transcript, { role: "user" as const, content: userMessage }];
      setTranscript(newTranscript);
  
      const agentResponseText = await generateAgentResponse({
        agentId: selection.agentId,
        candidateId: selection.candidateId,
        messages: newTranscript,
      });
      setTranscript(prev => [...prev, { role: "assistant" as const, content: agentResponseText }]);
      
      await playAudio(agentResponseText);
    };
  
    // Function to start recording
    const startRecording = async () => {
      if (isRecording) return;
      setIsRecording(true);
      try {
          const token = await getElevenLabsToken();
          if (!token) throw new Error("Failed to get API token.");
          
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          
          const WS_URL = `wss://api.elevenlabs.io/v1/speech-to-text/stream-from-pcm?model_id=eleven_multilingual_v2`;
          const socket = new WebSocket(WS_URL);
          socketRef.current = socket;
  
          socket.onopen = () => {
              socket.send(JSON.stringify({ api_key: token }));
              const mediaRecorder = new MediaRecorder(stream);
              mediaRecorderRef.current = mediaRecorder;
              mediaRecorder.ondataavailable = event => {
                  if (event.data.size > 0 && socket.readyState === 1) socket.send(event.data);
              };
              mediaRecorder.start(250);
          };
  
          socket.onmessage = async (event) => {
              const data = JSON.parse(event.data);
              if (data.text && data.is_final) {
                  stopRecording();
                  await handleAgentResponse(data.text);
              }
          };
  
          socket.onerror = (error) => console.error("WebSocket Error:", error);
          socket.onclose = () => setIsRecording(false);
  
      } catch (error) {
          console.error("Error starting recording:", error);
          setIsRecording(false);
      }
    };
  
    // Function to stop recording
    const stopRecording = () => {
      mediaRecorderRef.current?.stop();
      socketRef.current?.close();
      setIsRecording(false);
    };
    
    // Start the very first turn of the interview
    const startInterviewFlow = async () => {
      if (!selection.agentId || !selection.candidateId) {
        alert("Please select an agent and a candidate.");
        return;
      }
      setInterviewStarted(true);
      setTranscript([]);
  
      const agentResponseText = await generateAgentResponse({
        agentId: selection.agentId,
        candidateId: selection.candidateId,
        messages: [],
      });
      setTranscript([{ role: "assistant", content: agentResponseText }]);
      
      await playAudio(agentResponseText);
    };
  
    const stopInterviewFlow = async () => {
        stopRecording();
        if (audioContextRef.current) {
            await audioContextRef.current.close();
            audioContextRef.current = null;
        }
        
        if (selection.agentId && selection.candidateId && transcript.length > 0) {
            const transcriptText = transcript.map(msg => `${msg.role}: ${msg.content}`).join("\n");
            try {
                // We are not awaiting this, so the UI can reset immediately.
                // The analysis will run in the background.
                const runAnalysis = useAction(api.llm.analyze);
                runAnalysis({
                    transcript: transcriptText,
                    agentId: selection.agentId,
                    candidateId: selection.candidateId,
                });
                alert("Interview stopped. Analysis is running in the background.");
            } catch (error) {
                console.error("Analysis failed to trigger:", error);
                alert("Interview analysis failed to start. Check the console.");
            }
        }
        setInterviewStarted(false);
    };
  
    // Cleanup effect
    useEffect(() => {
      return () => {
        stopRecording();
        audioContextRef.current?.close();
      };
    }, []);
  
  
    // ---
    // JSX Rendering ---
  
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
                <Select onValueChange={(value) => setSelection({ ...selection, agentId: value as Id<"agents"> }) }>
                  <SelectTrigger><SelectValue placeholder="Select an interview agent..." /></SelectTrigger>
                  <SelectContent>
                    {allAgents?.map((agent) => (<SelectItem key={agent._id} value={agent._id}>{agent.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Select Candidate</Label>
                <Select onValueChange={(value) => setSelection({ ...selection, candidateId: value as Id<"candidates"> }) }>
                  <SelectTrigger><SelectValue placeholder="Select a candidate..." /></SelectTrigger>
                  <SelectContent>
                    {allCandidates?.map((candidate) => (<SelectItem key={candidate._id} value={candidate._id}>{candidate.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={startInterviewFlow} className="w-full">Start Interview</Button>
            </CardContent>
          </Card>
        </main>
      );
    }
  
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-24">
        <Card className="w-full max-w-4xl h-[70vh] flex flex-col">
          <CardHeader>
              <CardTitle>Interview in Progress</CardTitle>
              <CardDescription>
                  Agent: {allAgents?.find(a => a._id === selection.agentId)?.name || '...'} | 
                  Candidate: {allCandidates?.find(c => c._id === selection.candidateId)?.name || '...'}
              </CardDescription>
          </CardHeader>
          <CardContent className="flex-grow">
            <ScrollArea className="h-full w-full rounded-md border p-4">
              {transcript.map((message, index) => (
                <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} mb-4`}>
                  <div className={`px-4 py-2 rounded-lg ${message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                    <p><strong>{message.role === 'user' ? 'You' : 'Agent'}:</strong> {message.content}</p>
                  </div>
                </div>
              ))}
            </ScrollArea>
          </CardContent>
          <div className="flex items-center justify-center p-6 gap-4">
              <Button onClick={isRecording ? stopRecording : startRecording} disabled={isPlaying} size="lg" className={`${isRecording ? 'bg-orange-500 hover:bg-orange-600' : 'bg-green-500 hover:bg-green-600'}`}>
                  {isRecording ? 'Mic Off' : 'Mic On'}
              </Button>
              <Button size="lg" variant="destructive" onClick={stopInterviewFlow}>Stop Interview</Button>
          </div>
        </Card>
      </main>
    );
}
```

---
### Code Explanation (Refactored)

*   **`playAudio(text)` function**: This new helper function encapsulates the entire process of fetching audio from the backend and playing it. It sets the `isPlaying` state, makes the `fetch` call, and uses the Web Audio API to play the sound. This removes the code duplication that was previously in `startInterviewFlow` and `handleAgentResponse`.
*   **`handleAgentResponse`**: This function is now cleaner. After getting the agent's text response, it simply calls `await playAudio(agentResponseText)`.
*   **`startInterviewFlow`**: Similarly, this function now calls `await playAudio(agentResponseText)` to play the initial greeting.
*   **Note on `/api/generateAudio`**: A prominent note has been added to the top of the file and as a comment in the `playAudio` function to remind the developer that the `/api/generateAudio` route (which proxies the Convex HTTP action) is a required piece of the puzzle that must be implemented for TTS to work. The logic for the Convex HTTP action itself was already provided in `07-research-elevenlabs-integration.md`.

This refactoring makes the component logic easier to read and maintain.
