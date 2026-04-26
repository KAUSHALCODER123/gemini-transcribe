"use client";

import { useUser } from "@clerk/nextjs";
import { useState, useEffect, useCallback, useRef } from "react";

interface Transcript {
  id: number;
  filename: string;
  transcript: string;
  created_at: string;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

// ===== Toast Component =====
function Toast({
  message,
  type,
  onClose,
}: {
  message: string;
  type: "success" | "error";
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`toast toast-${type}`} onClick={onClose}>
      {type === "success" ? "✓" : "✕"} {message}
    </div>
  );
}

// ===== Hero (Signed Out) =====
function Hero() {
  return (
    <div className="hero">
      <div className="hero-badge">
        <span>🎙️</span>
        <span>Powered by Google Gemini</span>
      </div>
      <h1>
        Audio to Text in{" "}
        <span className="gradient-text">Seconds</span>
      </h1>
      <p>
        Upload any audio file and get accurate AI-powered transcriptions
        instantly. Sign in to get started.
      </p>
      <div className="hero-features">
        <div className="hero-feature">
          <div className="hero-feature-icon">✓</div>
          <span>MP3, WAV, OGG & more</span>
        </div>
        <div className="hero-feature">
          <div className="hero-feature-icon">✓</div>
          <span>Instant AI transcription</span>
        </div>
        <div className="hero-feature">
          <div className="hero-feature-icon">✓</div>
          <span>Secure cloud storage</span>
        </div>
      </div>
    </div>
  );
}

// ===== Dashboard (Signed In) =====
function Dashboard() {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchTranscripts = useCallback(async () => {
    try {
      const res = await fetch("/api/transcripts");
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setTranscripts(data.transcripts || []);
    } catch {
      setToast({ message: "Failed to load transcripts", type: "error" });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTranscripts();
  }, [fetchTranscripts]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) setFile(selected);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && dropped.type.startsWith("audio/")) {
      setFile(dropped);
    } else {
      setToast({ message: "Please drop an audio file", type: "error" });
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("audio", file);

      const res = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Transcription failed");
      }

      setToast({ message: "Audio transcribed successfully!", type: "success" });
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      fetchTranscripts();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setToast({ message: msg, type: "error" });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/transcripts/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setToast({ message: "Transcript deleted", type: "success" });
      setTranscripts((prev) => prev.filter((t) => t.id !== id));
    } catch {
      setToast({ message: "Failed to delete", type: "error" });
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast({ message: "Copied to clipboard!", type: "success" });
    } catch {
      setToast({ message: "Failed to copy", type: "error" });
    }
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <p>Upload audio files and view your transcriptions</p>
      </div>

      {/* Upload Card */}
      <div className="upload-card">
        <h2>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          Upload Audio
        </h2>

        {isUploading ? (
          <div className="processing">
            <div className="processing-spinner" />
            <p>Transcribing your audio with Gemini AI...</p>
          </div>
        ) : (
          <>
            <div
              className={`dropzone ${dragOver ? "drag-over" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <input
                type="file"
                accept="audio/*,.mp3,.wav,.ogg,.webm,.flac,.aac,.m4a"
                onChange={handleFileChange}
                ref={fileInputRef}
                id="audio-file-input"
              />
              <div className="dropzone-icon">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M12 2a3 3 0 00-3 3v7a3 3 0 006 0V5a3 3 0 00-3-3z" />
                  <path d="M19 10v2a7 7 0 01-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="22" />
                </svg>
              </div>
              <h3>Drop your audio file here</h3>
              <p>or click to browse · MP3, WAV, OGG, WebM, FLAC, M4A · Max 10MB</p>
            </div>

            {file && (
              <>
                <div className="file-preview">
                  <div className="file-icon">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M9 18V5l12-2v13" />
                      <circle cx="6" cy="18" r="3" />
                      <circle cx="18" cy="16" r="3" />
                    </svg>
                  </div>
                  <div className="file-info">
                    <div className="file-name">{file.name}</div>
                    <div className="file-size">{formatFileSize(file.size)}</div>
                  </div>
                  <button
                    className="file-remove"
                    onClick={() => {
                      setFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    aria-label="Remove file"
                  >
                    ✕
                  </button>
                </div>
                <div className="upload-actions">
                  <button
                    className="btn btn-primary"
                    onClick={handleUpload}
                    id="transcribe-btn"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    Transcribe Now
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Transcripts Section */}
      <div className="transcripts-section">
        <div className="section-header">
          <h2>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            Your Transcripts
          </h2>
          {transcripts.length > 0 && (
            <span className="transcript-count">{transcripts.length}</span>
          )}
        </div>

        {isLoading ? (
          <div className="processing" style={{ padding: "40px" }}>
            <div className="processing-spinner" />
            <p>Loading transcripts...</p>
          </div>
        ) : transcripts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🎧</div>
            <h3>No transcripts yet</h3>
            <p>Upload an audio file above to get started</p>
          </div>
        ) : (
          <div className="transcripts-list">
            {transcripts.map((t) => (
              <div key={t.id} className="transcript-card" id={`transcript-${t.id}`}>
                <div className="transcript-header">
                  <div className="transcript-meta">
                    <div className="transcript-filename">🎵 {t.filename}</div>
                    <div className="transcript-date">
                      {formatDate(t.created_at)}
                    </div>
                  </div>
                </div>
                <div className="transcript-text">{t.transcript}</div>
                <div className="transcript-actions">
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleCopy(t.transcript)}
                  >
                    📋 Copy
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(t.id)}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

// ===== Page =====
export default function Home() {
  const { isSignedIn, isLoaded } = useUser();

  if (!isLoaded) {
    return (
      <div className="hero">
        <div className="processing">
          <div className="processing-spinner" />
        </div>
      </div>
    );
  }

  return isSignedIn ? <Dashboard /> : <Hero />;
}
