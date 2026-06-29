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
