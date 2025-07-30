import { useState, useEffect } from "react";
import {
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  ExternalLink,
} from "lucide-react";

export type LinkStatus =
  | "pending" // Just shared, waiting to be processed
  | "processing" // AI is analyzing content
  | "completed" // Successfully processed
  | "failed" // Processing failed
  | "retrying" // Failed, attempting retry
  | "archived"; // User archived/dismissed

export interface LinkData {
  id: string;
  url: string;
  title: string;
  channel: string;
  author: string;
  sharedAt: string;
  status: LinkStatus;
  summary?: string;
  tags?: string[];
  contentType?: string;
  processingStarted?: string;
  processingCompleted?: string;
  errorMessage?: string;
  retryCount?: number;
  googleDocUrl?: string; // NEW: Generated Google Doc link
  lastUpdated: string;
}

// Real-time status indicators
const StatusBadge = ({
  status,
  lastUpdated,
}: {
  status: LinkStatus;
  lastUpdated: string;
}) => {
  const getStatusConfig = (status: LinkStatus) => {
    switch (status) {
      case "pending":
        return {
          icon: Clock,
          text: "Pending",
          className:
            "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200",
          pulse: false,
        };
      case "processing":
        return {
          icon: RefreshCw,
          text: "Processing",
          className:
            "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200",
          pulse: true,
        };
      case "completed":
        return {
          icon: CheckCircle,
          text: "Completed",
          className:
            "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200",
          pulse: false,
        };
      case "failed":
        return {
          icon: AlertCircle,
          text: "Failed",
          className:
            "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200",
          pulse: false,
        };
      case "retrying":
        return {
          icon: RefreshCw,
          text: "Retrying",
          className:
            "bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200",
          pulse: true,
        };
      case "archived":
        return {
          icon: CheckCircle,
          text: "Archived",
          className:
            "bg-gray-100 dark:bg-gray-900/30 text-gray-600 dark:text-gray-400",
          pulse: false,
        };
    }
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;
  const timeSinceUpdate = getTimeDifference(lastUpdated);

  return (
    <div className="flex items-center space-x-2">
      <span
        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${config.className}`}
      >
        <Icon
          className={`w-3 h-3 mr-1 ${config.pulse ? "animate-spin" : ""}`}
        />
        {config.text}
      </span>
      <span
        className="text-xs text-gray-500 dark:text-gray-400"
        title={`Last updated: ${new Date(lastUpdated).toLocaleString()}`}
      >
        {timeSinceUpdate}
      </span>
    </div>
  );
};

// Google Doc Integration Component
const GoogleDocLink = ({
  link,
  onDocGenerated,
}: {
  link: LinkData;
  onDocGenerated: (docUrl: string) => void;
}) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const generateGoogleDoc = async () => {
    setIsGenerating(true);
    try {
      // Simulate API call to generate Google Doc
      const response = await fetch("/api/generate-google-doc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          linkId: link.id,
          title: link.title,
          summary: link.summary,
          originalUrl: link.url,
        }),
      });

      const data = await response.json();
      onDocGenerated(data.googleDocUrl);
    } catch (error) {
      console.error("Failed to generate Google Doc:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex items-center space-x-2">
      {link.googleDocUrl ? (
        <a
          href={link.googleDocUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center space-x-1 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm"
        >
          <ExternalLink className="w-4 h-4" />
          <span>Open in Google Docs</span>
        </a>
      ) : (
        <button
          onClick={generateGoogleDoc}
          disabled={isGenerating || link.status !== "completed"}
          className="flex items-center space-x-1 px-3 py-1 text-sm bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-lg border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/30 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ExternalLink
            className={`w-4 h-4 ${isGenerating ? "animate-pulse" : ""}`}
          />
          <span>{isGenerating ? "Generating..." : "Create Google Doc"}</span>
        </button>
      )}
    </div>
  );
};

// Real-time updates hook
export const useRealTimeStatus = (linkId: string) => {
  const [status, setStatus] = useState<LinkStatus>("pending");
  const [lastUpdated, setLastUpdated] = useState<string>(
    new Date().toISOString()
  );

  useEffect(() => {
    // WebSocket connection for real-time updates
    const ws = new WebSocket(`ws://localhost:8000/ws/status/${linkId}`);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setStatus(data.status);
      setLastUpdated(data.lastUpdated);
    };

    // Fallback polling for status updates
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/links/${linkId}/status`);
        const data = await response.json();
        setStatus(data.status);
        setLastUpdated(data.lastUpdated);
      } catch (error) {
        console.error("Failed to poll status:", error);
      }
    }, 5000); // Poll every 5 seconds

    return () => {
      ws.close();
      clearInterval(pollInterval);
    };
  }, [linkId]);

  return { status, lastUpdated };
};

// Status explanation for users
export const StatusExplanation = () => (
  <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 space-y-3">
    <h3 className="font-semibold text-gray-900 dark:text-gray-100">
      Status Meanings:
    </h3>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div className="flex items-center space-x-2">
        <Clock className="w-4 h-4 text-yellow-600" />
        <span className="text-sm">
          <strong>Pending:</strong> Link shared, queued for processing
        </span>
      </div>
      <div className="flex items-center space-x-2">
        <RefreshCw className="w-4 h-4 text-blue-600 animate-spin" />
        <span className="text-sm">
          <strong>Processing:</strong> AI analyzing content & generating summary
        </span>
      </div>
      <div className="flex items-center space-x-2">
        <CheckCircle className="w-4 h-4 text-green-600" />
        <span className="text-sm">
          <strong>Completed:</strong> Summary ready, Google Doc can be created
        </span>
      </div>
      <div className="flex items-center space-x-2">
        <AlertCircle className="w-4 h-4 text-red-600" />
        <span className="text-sm">
          <strong>Failed:</strong> Could not process (invalid URL, timeout,
          etc.)
        </span>
      </div>
    </div>
  </div>
);

// Utility function
const getTimeDifference = (timestamp: string): string => {
  const now = new Date();
  const then = new Date(timestamp);
  const diff = now.getTime() - then.getTime();

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return `${seconds}s ago`;
};

export { StatusBadge, GoogleDocLink };
