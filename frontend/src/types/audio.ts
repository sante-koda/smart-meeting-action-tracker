export interface LocalAudioPayload {
  id: string;
  timestamp: string;
  durationSeconds: number;
  rawBlobSize: number;
  compressedBlobSize: number;
  audioBlob: Blob;
  status: 'transcoded' | 'cached' | 'pending_sync';
}
