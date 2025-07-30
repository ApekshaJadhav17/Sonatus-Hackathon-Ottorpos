import { useState, useMemo } from "react";
import {
  Search,
  ExternalLink,
  Clock,
  User,
  Hash,
  FileText,
  AlertCircle,
  Download,
} from "lucide-react";
import AdvancedFilters from "../components/AdvancedFilters";
import {
  StatusBadge,
  GoogleDocLink,
  StatusExplanation,
  LinkData,
} from "../components/StatusSystem";

interface FilterState {
  channels: string[];
  authors: string[];
  dateRange: {
    start: string;
    end: string;
  };
  status: string[];
  contentTypes: string[];
  tags: string[];
}

const Links = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [showStatusHelp, setShowStatusHelp] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    channels: [],
    authors: [],
    dateRange: { start: "", end: "" },
    status: [],
    contentTypes: [],
    tags: [],
  });

  // Enhanced mock data with real-time status
  const links: LinkData[] = [
    {
      id: "1",
      title: "React 19 Performance Improvements",
      url: "https://react.dev/blog/2024/04/25/react-19",
      channel: "#react-updates",
      author: "Dan Abramov",
      sharedAt: "2024-07-29T14:00:00Z",
      summary:
        "Comprehensive overview of React 19's new features including automatic batching, suspense improvements, and concurrent features that boost performance by up to 40%.",
      tags: ["react", "performance", "javascript"],
      status: "completed",
      contentType: "documentation",
      processingCompleted: "2024-07-29T14:05:00Z",
      googleDocUrl: "https://docs.google.com/document/d/1abc123/edit",
      lastUpdated: "2024-07-29T14:05:00Z",
    },
    {
      id: "2",
      title: "TypeScript 5.0 Release Notes",
      url: "https://devblogs.microsoft.com/typescript/announcing-typescript-5-0/",
      channel: "#typescript",
      author: "Microsoft",
      sharedAt: "2024-07-29T09:00:00Z",
      summary:
        "TypeScript 5.0 introduces decorators, const type parameters, and improved bundle size. Major improvements to type inference and IDE performance.",
      tags: ["typescript", "release", "javascript"],
      status: "completed",
      contentType: "article",
      processingCompleted: "2024-07-29T09:08:00Z",
      lastUpdated: "2024-07-29T09:08:00Z",
    },
    {
      id: "3",
      title: "Advanced CSS Grid Techniques",
      url: "https://css-tricks.com/advanced-grid-techniques",
      channel: "#design",
      author: "CSS-Tricks",
      sharedAt: "2024-07-28T16:00:00Z",
      summary:
        "Deep dive into advanced CSS Grid features including subgrid, grid areas, and responsive layouts without media queries.",
      tags: ["css", "grid", "responsive"],
      status: "processing",
      contentType: "tutorial",
      processingStarted: "2024-07-28T16:02:00Z",
      lastUpdated: "2024-07-29T16:15:00Z",
    },
    {
      id: "4",
      title: "Node.js Best Practices 2024",
      url: "https://github.com/goldbergyoni/nodebestpractices",
      channel: "#coding",
      author: "Yoni Goldberg",
      sharedAt: "2024-07-27T10:00:00Z",
      summary:
        "Comprehensive guide covering security, performance, and architecture patterns for Node.js applications in production.",
      tags: ["nodejs", "best-practices", "security"],
      status: "failed",
      contentType: "repository",
      errorMessage: "Repository too large to process automatically",
      retryCount: 2,
      lastUpdated: "2024-07-27T10:15:00Z",
    },
    {
      id: "5",
      title: "Building Scalable Microservices with Docker",
      url: "https://www.youtube.com/watch?v=example123",
      channel: "#general",
      author: "John Doe",
      sharedAt: "2024-07-29T08:30:00Z",
      status: "pending",
      contentType: "video",
      lastUpdated: "2024-07-29T08:30:00Z",
    },
  ];

  // Apply filters and search
  const filteredLinks = useMemo(() => {
    return links.filter((link) => {
      // Search filter
      const matchesSearch =
        !searchTerm ||
        link.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (link.summary &&
          link.summary.toLowerCase().includes(searchTerm.toLowerCase())) ||
        link.tags?.some((tag) =>
          tag.toLowerCase().includes(searchTerm.toLowerCase())
        );

      // Channel filter
      const matchesChannel =
        filters.channels.length === 0 ||
        filters.channels.includes(link.channel);

      // Author filter
      const matchesAuthor =
        filters.authors.length === 0 || filters.authors.includes(link.author);

      // Status filter
      const matchesStatus =
        filters.status.length === 0 || filters.status.includes(link.status);

      // Content type filter
      const matchesContentType =
        filters.contentTypes.length === 0 ||
        (link.contentType && filters.contentTypes.includes(link.contentType));

      // Tags filter
      const matchesTags =
        filters.tags.length === 0 ||
        (link.tags &&
          filters.tags.some((filterTag) => link.tags!.includes(filterTag)));

      // Date range filter
      const matchesDateRange =
        (!filters.dateRange.start ||
          new Date(link.sharedAt) >= new Date(filters.dateRange.start)) &&
        (!filters.dateRange.end ||
          new Date(link.sharedAt) <= new Date(filters.dateRange.end));

      return (
        matchesSearch &&
        matchesChannel &&
        matchesAuthor &&
        matchesStatus &&
        matchesContentType &&
        matchesTags &&
        matchesDateRange
      );
    });
  }, [links, searchTerm, filters]);

  const handleGoogleDocGenerated = (linkId: string, docUrl: string) => {
    // In real app, this would update the link in state/cache
    console.log(`Google Doc generated for ${linkId}: ${docUrl}`);
  };

  const getContentTypeIcon = (contentType?: string) => {
    switch (contentType) {
      case "video":
        return "🎥";
      case "documentation":
        return "📚";
      case "article":
        return "📄";
      case "repository":
        return "💻";
      case "tutorial":
        return "🎓";
      default:
        return "🔗";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} day${days > 1 ? "s" : ""} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
    return "Just now";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Shared Links
          </h1>
          <p className="mt-1 text-gray-500 dark:text-gray-400">
            Browse and search through all shared links with AI-generated
            summaries and Google Docs integration
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <button
            onClick={() => setShowStatusHelp(!showStatusHelp)}
            className="btn-secondary flex items-center space-x-2"
          >
            <AlertCircle className="w-4 h-4" />
            <span>Status Help</span>
          </button>
          <button className="btn-secondary flex items-center space-x-2">
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Status Help */}
      {showStatusHelp && <StatusExplanation />}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input
          type="text"
          placeholder="Search links by title, content, or tags..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input pl-10 w-full"
        />
      </div>

      {/* Advanced Filters */}
      <AdvancedFilters onFiltersChange={setFilters} />

      {/* Results Summary */}
      <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
        <span>
          Showing {filteredLinks.length} of {links.length} links
        </span>
        <div className="flex items-center space-x-4">
          <span>
            Processed: {links.filter((l) => l.status === "completed").length}
          </span>
          <span>
            Processing: {links.filter((l) => l.status === "processing").length}
          </span>
          <span>
            Pending: {links.filter((l) => l.status === "pending").length}
          </span>
          <span>
            Failed: {links.filter((l) => l.status === "failed").length}
          </span>
        </div>
      </div>

      {/* Links List */}
      <div className="space-y-4">
        {filteredLinks.map((link) => (
          <div
            key={link.id}
            className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow duration-200"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-3 mb-2">
                  <span className="text-lg">
                    {getContentTypeIcon(link.contentType)}
                  </span>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                    {link.title}
                  </h3>
                  <StatusBadge
                    status={link.status}
                    lastUpdated={link.lastUpdated}
                  />
                </div>

                {link.summary && (
                  <p className="text-gray-600 dark:text-gray-300 mb-4 leading-relaxed">
                    {link.summary}
                  </p>
                )}

                {link.status === "failed" && link.errorMessage && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 mb-4">
                    <p className="text-red-700 dark:text-red-300 text-sm">
                      <strong>Error:</strong> {link.errorMessage}
                      {link.retryCount && ` (Retried ${link.retryCount} times)`}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400 mb-4">
                  <div className="flex items-center space-x-1">
                    <Hash className="w-4 h-4" />
                    <span>{link.channel}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <User className="w-4 h-4" />
                    <span>{link.author}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Clock className="w-4 h-4" />
                    <span>{formatDate(link.sharedAt)}</span>
                  </div>
                  {link.contentType && (
                    <div className="flex items-center space-x-1">
                      <FileText className="w-4 h-4" />
                      <span className="capitalize">{link.contentType}</span>
                    </div>
                  )}
                </div>

                {link.tags && link.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {link.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Google Doc Integration */}
                {link.status === "completed" && (
                  <div className="mt-4">
                    <GoogleDocLink
                      link={link}
                      onDocGenerated={(docUrl) =>
                        handleGoogleDocGenerated(link.id, docUrl)
                      }
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-col space-y-2 ml-4">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary flex items-center space-x-2 text-sm"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Visit</span>
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredLinks.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">
            No links found matching your search criteria.
          </p>
        </div>
      )}
    </div>
  );
};

export default Links;
