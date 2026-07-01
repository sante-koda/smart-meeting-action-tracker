export interface LocalAudioPayload {
  id: string;
  timestamp: string;
  durationSeconds: number;
  rawBlobSize: number;
  compressedBlobSize: number;
  audioBlob: Blob;
  title?: string;
  meetingId?: string;
  uploadStatus: 'idle' | 'uploading' | 'synced' | 'failed';
}
