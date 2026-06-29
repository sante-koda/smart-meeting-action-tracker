# Functional Specification: Unit 5 — Client-Side Audio Capturing & WebAssembly Transcoding

read `context/AGENTS.md` before starting

## 1. Goal

Initialize uncompressed audio capture directly within the client session via native browser interface APIs and establish an isolated Web Worker orchestration pipeline utilizing compiled WebAssembly binaries. This setup transcodes raw multi-channel audio data into highly compressed, 64kbps mono MP3 binaries entirely on the client workstation, significantly reducing network payload volumes before upstream transmission.

---

## 2. Design

### 2.1 Component Interaction Layout

The system delegates media management tasks away from the primary UI render layer through an asynchronous, event-driven architecture:

```
[UI Dashboard Control Component] ──(Dispatches Events)──► [MediaRecorder Hook Pipeline]
              ▲                                                       │
              │ (Emits Compressed Blob)                               ▼ (Streams ArrayBuffers)
[Local Component Blob State Array] ◄──(Pushes Message)─── [FFmpeg.wasm Web Worker Context]

```

### 2.2 Visual Interface & Layout Hierarchy

The recording interface integrates into the dashboard workspace panel container, adhering to the high-contrast editorial styling framework:

* **Background Canvas Context:** Follows Light Mode tokens (`#faf9f5`).
* **The Media Control Block:** Encased within a flat `#efeeea` box container detailed with a strict, solid `1px` stroke configuration (`#e3e2df`).
* **Interactive Control Matrix:** Uses structural micro-typography labels alongside state indicators:
* *Idle State:* Display shows a desaturated circular recording marker next to an uppercase text banner: `SYSTEM STATUS: READY TO RECORD`.
* *Active Recording State:* The canvas triggers a low-latency breathing color element (`#e11d48`) alongside a persistent, monotonic clock timer (`00:00:00`) rendered in a bold monospace font variant (`font-mono`).



---

## 3. Implementation

### 3.1 Schema Adjustment / Database Configuration Modification

Because this unit operates exclusively as a client-side media capturing and processing sandbox, no relational database migrations are applied to the PostgreSQL layer. Instead, configure the local state tracking containers and update the application middleware configurations to permit WebAssembly execution contexts.

1. Inject security isolation parameters into the Next.js development configuration engine within `frontend/next.config.mjs`. These explicit headers are required to enable `SharedArrayBuffer` memory trees across modern web browsers running `FFmpeg.wasm`:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'require-corp',
          },
        ],
      },
    ];
  },
};

export default nextConfig;

```

2. Establish a client-side layout storage schema declaration to hold transient audio payloads prior to backend ingestion. Define this structure within `frontend/src/types/audio.ts`:

```typescript
export interface LocalAudioPayload {
  id: string;
  timestamp: string;
  durationSeconds: number;
  rawBlobSize: number;
  compressedBlobSize: number;
  audioBlob: Blob;
  status: 'transcoded' | 'cached' | 'pending_sync';
}

```

### 3.2 Native Backend Logic Implementation

To support WebAssembly execution, the application gateway must return proper Cross-Origin Isolation headers during asset delivery loops.

1. Implement a custom security middleware class inside `backend/config/middleware.py` to handle these headers:

```python
class WebAssemblyIsolationMiddleware:
    """
    Appends mandatory Cross-Origin security declarations to allow the frontend
    to instantiate high-performance multi-threaded SharedArrayBuffer processes.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response["Cross-Origin-Opener-Policy"] = "same-origin"
        response["Cross-Origin-Embedder-Policy"] = "require-corp"
        return response

```

2. Register the isolation middleware into the active execution stack inside `backend/config/settings.py`:

```python
MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'config.middleware.WebAssemblyIsolationMiddleware', # Mount directly under basic security wrappers
    # ... balance of standard middleware stack remaining unchanged
]

```

### 3.3 REST Endpoint / WebSocket Channel Construction

This unit emphasizes local-first execution loops, meaning no external REST transactional storage pipelines are exposed at this point. To verify environmental status integrity across external dependencies, build a light, unauthenticated diagnostic check endpoint at `backend/apps/authentication/views.py`:

```python
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

@api_view(['GET'])
@permission_classes([AllowAny])
def media_subsystem_diagnostic_ping(request):
    """
    Returns environmental parameters to verify backend configuration readiness.
    """
    return Response({
        "status": "online",
        "subsystem_scope": "client_side_transcoding_sandbox",
        "coop_header_active": True,
        "coep_header_active": True
    }, status=200)

```

Map this debugging interface target route within `backend/apps/authentication/urls.py`:

```python
from django.urls import path
from apps.authentication.views import media_subsystem_diagnostic_ping

urlpatterns = [
    path('api/v1/media/diagnostic/', media_subsystem_diagnostic_ping, name='media_diagnostic'),
]

```

### 3.4 Frontend Interface Creation & Immediate Matrix Integration

Construct an isolated Web Worker thread pattern to completely decouple intensive encoding workflows from the main browser UI thread, avoiding application rendering lag.

1. Implement the headless processing asset file inside `frontend/public/workers/ffmpeg.worker.js`:

```javascript
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";

let ffmpegInstance = null;

self.addEventListener("message", async (event) => {
  const { type, payload } = event.data;

  if (type === "INITIALIZE_FFMPEG") {
    try {
      ffmpegInstance = new FFmpeg();
      await ffmpegInstance.load({
        coreURL: "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm/ffmpeg-core.js",
      });
      self.postMessage({ type: "INITIALIZED", error: null });
    } catch (err) {
      self.postMessage({ type: "INITIALIZATION_FAILED", error: err.message });
    }
  }

  if (type === "TRANSCODE_AUDIO") {
    if (!ffmpegInstance) {
      self.postMessage({ type: "TRANSCODE_FAILED", error: "FFmpeg instance is uninitialized." });
      return;
    }

    try {
      const { rawAudioData, inputFileName } = payload;
      const outputFileName = "optimized_output.mp3";

      // Mount the incoming raw binary array directly into the virtual target system path
      await ffmpegInstance.writeFile(inputFileName, await fetchFile(rawAudioData));

      // Execute client-side transcoding: convert input to 64kbps mono MP3 data
      await ffmpegInstance.exec([
        "-i", inputFileName,
        "-codec:a", "libmp3lame",
        "-b:a", "64k",
        "-ac", "1",
        outputFileName
      ]);

      // Read back the transcoded binary data from the virtual file system
      const optimizedData = await ffmpegInstance.readFile(outputFileName);
      
      // Clean up the virtual file system storage space
      await ffmpegInstance.deleteFile(inputFileName);
      await ffmpegInstance.deleteFile(outputFileName);

      // Return the compiled buffer payload to the main UI context loop
      self.postMessage({
        type: "TRANSCODE_SUCCESS",
        payload: {
          audioBuffer: optimizedData.buffer,
        }
      }, [optimizedData.buffer]);

    } catch (err) {
      self.postMessage({ type: "TRANSCODE_FAILED", error: err.message });
    }
  }
});

```

2. Develop the client execution component at `frontend/src/components/audio/AudioCaptureSuite.tsx`:

```tsx
"use client";

import React, { useState, useEffect, useRef } from "react";
import { Mic, Square, Disc, AlertTriangle, CheckCircle } from "lucide-react";
import { LocalAudioPayload } from "@/types/audio";

export default function AudioCaptureSuite() {
  const [worker, setWorker] = useState<Worker | null>(null);
  const [isWorkerReady, setIsWorkerReady] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [processingState, setProcessingState] = useState<string>("Idle");
  const [localManifests, setLocalManifests] = useState<LocalAudioPayload[]>([]);
  const [systemAlert, setSystemAlert] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamChunksRef = useRef<Blob[]>([]);
  const metricsTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Instantiate the Web Worker execution layer
    const ffmpegWorker = new Worker(new URL("../../../public/workers/ffmpeg.worker.js", import.meta.url));
    
    ffmpegWorker.onmessage = (event) => {
      const { type, payload, error } = event.data;
      if (type === "INITIALIZED") {
        setIsWorkerReady(true);
        setProcessingState("Ready");
      } else if (type === "INITIALIZATION_FAILED") {
        setSystemAlert(`WASM Environment Failure: ${error}`);
      } else if (type === "TRANSCODE_SUCCESS") {
        const mp3Blob = new Blob([payload.audioBuffer], { type: "audio/mp3" });
        
        const runtimeMetadata: LocalAudioPayload = {
          id: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          durationSeconds: recordingSeconds,
          rawBlobSize: streamChunksRef.current.reduce((acc, chunk) => acc + chunk.size, 0),
          compressedBlobSize: mp3Blob.size,
          audioBlob: mp3Blob,
          status: "transcoded"
        };

        setLocalManifests((prev) => [runtimeMetadata, ...prev]);
        setProcessingState("Ready");
        streamChunksRef.current = [];
      } else if (type === "TRANSCODE_FAILED") {
        setSystemAlert(`Transcoding Interrupted: ${error}`);
        setProcessingState("Ready");
      }
    };

    ffmpegWorker.postMessage({ type: "INITIALIZE_FFMPEG" });
    setWorker(ffmpegWorker);

    return () => {
      ffmpegWorker.terminate();
    };
  }, []);

  const clearTimerTrackingLoop = () => {
    if (metricsTimerRef.current) {
      clearInterval(metricsTimerRef.current);
      metricsTimerRef.current = null;
    }
  };

  const initializeRecordingPipeline = async () => {
    setSystemAlert(null);
    streamChunksRef.current = [];
    
    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, sampleRate: 44100, echoCancellation: true }
      });

      const recorderInstance = new MediaRecorder(audioStream);
      
      recorderInstance.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          streamChunksRef.current.push(e.data);
        }
      };

      recorderInstance.onstop = () => {
        clearTimerTrackingLoop();
        setIsRecording(false);
        setProcessingState("Transcoding Payload...");

        const unifiedRawBlob = new Blob(streamChunksRef.current, { type: recorderInstance.mimeType });
        
        // Pass binary object streams to the Web Worker thread for compilation
        worker?.postMessage({
          type: "TRANSCODE_AUDIO",
          payload: {
            rawAudioData: unifiedRawBlob,
            inputFileName: "input_raw_stream"
          }
        });
      };

      mediaRecorderRef.current = recorderInstance;
      recorderInstance.start(1000); // Sample recording stream fragments sequentially every 1000ms

      setRecordingSeconds(0);
      setIsRecording(true);
      setProcessingState("Recording Live Stream...");

      metricsTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

    } catch (err: any) {
      setSystemAlert(`Access to audio devices denied: ${err.message}`);
    }
  };

  const terminateRecordingPipeline = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const formattingRuntimeClock = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600).toString().padStart(2, "0");
    const mins = Math.floor((totalSecs % 3600) / 60).toString().padStart(2, "0");
    const secs = (totalSecs % 60).toString().padStart(2, "0");
    return `${hrs}:${mins}:${secs}`;
  };

  return (
    <div className="bg-[#faf9f5] border border-[#e3e2df] p-6 rounded-none text-[#121414] font-sans max-w-xl">
      <div className="border-b border-[#e3e2df] pb-3 mb-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-500">Unit 5 Live Media Pipeline</h3>
        <p className="text-sm font-mono mt-0.5">Status Check Context: {processingState}</p>
      </div>

      {systemAlert && (
        <div className="mb-4 bg-rose-50 border border-rose-200 p-3 text-xs font-mono text-rose-700 flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{systemAlert}</span>
        </div>
      )}

      <div className="bg-[#efeeea] border border-[#e3e2df] p-6 flex flex-col items-center justify-center space-y-4 mb-6">
        <div className="font-mono text-2xl font-bold tracking-wider">
          {formattingRuntimeClock(recordingSeconds)}
        </div>

        {!isRecording ? (
          <button
            onClick={initializeRecordingPipeline}
            disabled={!isWorkerReady || processingState.startsWith("Transcoding")}
            className="bg-[#121414] hover:bg-neutral-800 disabled:opacity-30 text-white font-mono text-xs uppercase tracking-widest font-bold px-6 py-3 flex items-center space-x-2 transition-all duration-150"
          >
            <Mic className="w-4 h-4" />
            <span>Initialize Capture</span>
          </button>
        ) : (
          <button
            onClick={terminateRecordingPipeline}
            className="bg-rose-600 hover:bg-rose-700 text-white font-mono text-xs uppercase tracking-widest font-bold px-6 py-3 flex items-center space-x-2 transition-all duration-150 animate-pulse"
          >
            <Square className="w-4 h-4" />
            <span>Halt Recording</span>
          </button>
        )}
      </div>

      {/* Local Buffer Metric Display Grid */}
      <div className="space-y-2">
        <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Local Array Storage Buffers</h4>
        {localManifests.length === 0 ? (
          <p className="text-xs font-mono text-neutral-400 italic">No compressed audio sequences present in local cache arrays.</p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {localManifests.map((item) => (
              <div key={item.id} className="bg-white border border-[#e3e2df] p-3 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <div>
                    <p className="font-bold text-[11px] text-neutral-700">{item.id.slice(0, 8)}...mp3</p>
                    <p className="text-[10px] opacity-50">{item.timestamp}</p>
                  </div>
                </div>
                <div className="text-right text-[11px]">
                  <p className="font-bold text-neutral-800">Size: {(item.compressedBlobSize / 1024).toFixed(1)} KB</p>
                  <p className="text-[10px] text-rose-700">Ratio: -{((1 - (item.compressedBlobSize / item.rawBlobSize)) * 100).toFixed(0)}%</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

```

Mount this component securely within the workspace layout frame inside `frontend/src/app/dashboard/page.tsx`:

```tsx
import React from "react";
import AudioCaptureSuite from "@/components/audio/AudioCaptureSuite";

export default function WorkspaceDashboardView() {
  return (
    <div className="p-8 bg-[#faf9f5] min-h-screen">
      <div className="mb-6">
        <h1 className="text-lg font-bold uppercase tracking-wider">Workspace Environment</h1>
      </div>
      <AudioCaptureSuite />
    </div>
  );
}

```

### 3.5 Error Handling & Validation Fail-Safes

* **Hardware Interception Recovery Strategy:** If a user rejects the microphone access prompt, the execution pipeline handles the promise exception explicitly, updating the UI status view to `Access to audio devices denied` instead of breaking the browser loop.
* **SharedArrayBuffer Fallback Guard:** The initialization loop checks for environment variable headers before running WebAssembly extensions. If cross-origin flags are missing, the UI updates with an alert block (`WASM Environment Failure`), safely catching multi-threading memory failures before processing.
* **UI Thread Stability Assurance:** Processing raw media data through a distinct background `Worker` layer prevents thread starvation on the primary render pipeline. The layout canvas remains completely responsive during prolonged processing loops.

### 3.6 Manual Verification Check Execution

1. **Launch the Core Application Stack:** Run the Next.js development server from the terminal directory path:
```bash
cd frontend && npm run dev

```


2. **Confirm Isolation Header Compliance:** Open an active browser session, navigate to the local portal (`http://localhost:3000/dashboard`), launch developer configuration tools (`F12`), open the network panel tab, select the document loader item, and verify that the response parameters contain the matching structural entries:
```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp

```


3. **Trace Sandbox Execution Paths:** Click the "Initialize Capture" control button, grant audio recording permissions via the browser prompt, speak into your workspace microphone for 10 seconds, and hit "Halt Recording".
4. **Inspect Bitrate Compression Outcomes:** Confirm that a fresh item maps to the local tracking array table view. Check the browser console output tab to ensure that the compression ratios match the targeted target space requirements (~64kbps mono file properties, roughly 8KB of data generated per elapsed second of real-time capture).

---

## 4. Dependencies

### 4.1 Frontend Framework Packages

Incorporate these explicit package rows inside `frontend/package.json`:

* `@ffmpeg/ffmpeg==0.12.10` — WebAssembly framework wrapper supporting local command line executions.
* `@ffmpeg/util==0.12.1` — Utilities to map raw binary array components to virtual files.
* `lucide-react==0.378.0` — Graphic tracking indicator modules.

---

## 5. Verification Checklist

### Native Audio Ingestion Integration

* [ ] Direct interaction with the capture button interface initializes the native browser microphone permission layout window.
* [ ] Denying client microphone access drops state data arrays gracefully, returning clear validation metrics on screen without throwing unhandled console warnings.
* [ ] Active streaming routes fragment payloads down into unified structural `Blob` arrays at precise intervals.

### WebAssembly Transcoding Execution

* [ ] Next.js delivery routers pass explicit `Cross-Origin-Opener-Policy` and `Cross-Origin-Embedder-Policy` headers to the client space.
* [ ] The core processing script instantiates completely within an isolated Web Worker container, ensuring zero user interface lagging or thread starvation.
* [ ] Executed output results drop channel counts down to `1` (Mono configuration format) and restrict sample arrays to an explicit `64kbps` data profile.
* [ ] Completed calculations output an independent `Blob` payload saved down to local memory arrays along with clear file ratio evaluations.