import { useCallback, useState } from 'react';
import { useConversation } from '@elevenlabs/react';
import '../App.css';

export default function PlaygroundPage() {
  const [errorMsg, setErrorMsg] = useState('');

  const conversation = useConversation({
    onConnect: () => console.log('Connected to ElevenLabs'),
    onDisconnect: () => console.log('Disconnected'),
    onMessage: (message) => console.log('Message:', message),
    onError: (error) => {
      console.error('Error:', error);
      setErrorMsg(typeof error === 'string' ? error : 'An error occurred');
    },
  });

  const startInterview = useCallback(async () => {
    try {
      setErrorMsg('');
      // 1. Explicitly ask for Mic Permission first
      await navigator.mediaDevices.getUserMedia({ audio: true });

      // 2. Start the session
      await conversation.startSession({
        agentId: 'agent_4001kc7gs179e99ax36nx5pv7351',
        connectionType: 'websocket',
      });
    } catch (err) {
      console.error(err);
      setErrorMsg('Microphone access denied or invalid Agent ID');
    }
  }, [conversation]);

  const stopInterview = useCallback(async () => {
    await conversation.endSession();
  }, [conversation]);

  // Helper to determine Orb Class
  const getOrbClass = () => {
    if (conversation.status !== 'connected') return 'orb';
    if (conversation.isSpeaking) return 'orb speaking';
    return 'orb listening';
  };

  return (
    <div className="container">
      <div className="eyebrow">// CANDIDATE_SCREENING</div>
      <h1>Turnstile</h1>

      {/* The Visualizer Orb */}
      <div className={getOrbClass()}></div>

      {/* Controls */}
      <div className="controls">
        <button
          className="btn-start"
          onClick={startInterview}
          disabled={conversation.status === 'connected'}
        >
          {conversation.status === 'connected' ? 'Interview Active' : 'Begin Interview'}
        </button>

        <button
          className="btn-stop"
          onClick={stopInterview}
          disabled={conversation.status !== 'connected'}
        >
          End Session
        </button>
      </div>

      {/* Debug/Status Info */}
      <div className="status">
        <p>
          Status: <strong>{conversation.status}</strong>
        </p>
        {errorMsg && <p style={{ color: 'red' }}>Error: {errorMsg}</p>}
      </div>
    </div>
  );
}


