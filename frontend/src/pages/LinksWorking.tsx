import { useState } from "react";
import {
  Search,
  Filter,
  ExternalLink,
  Clock,
  User,
  Hash,
  Eye,
} from "lucide-react";

const Links = () => {
  const [searchTerm, setSearchTerm] = useState("");

  // Mock data for demonstration
  const links = [
    {
      id: 1,
      title: "React 19 Performance Improvements",
      url: "https://react.dev/blog/2024/04/25/react-19",
      channel: "#react-updates",
      author: "Dan Abramov",
      sharedAt: "2 hours ago",
      summary:
        "Comprehensive overview of React 19's new features including automatic batching, suspense improvements, and concurrent features that boost performance by up to 40%.",
      tags: ["react", "performance", "javascript"],
      status: "processed",
      views: 45,
    },
    {
      id: 2,
      title: "TypeScript 5.0 Release Notes",
      url: "https://devblogs.microsoft.com/typescript/announcing-typescript-5-0/",
      channel: "#typescript",
      author: "Microsoft",
      sharedAt: "5 hours ago",
      summary:
        "TypeScript 5.0 introduces decorators, const type parameters, and improved bundle size. Major improvements to type inference and IDE performance.",
      tags: ["typescript", "release", "javascript"],
      status: "processed",
      views: 32,
    },
    {
      id: 3,
      title: "Advanced CSS Grid Techniques",
      url: "https://css-tricks.com/advanced-grid-techniques",
      channel: "#css-tricks",
      author: "CSS-Tricks",
      sharedAt: "1 day ago",
      summary:
        "Deep dive into advanced CSS Grid features including subgrid, grid areas, and responsive layouts without media queries.",
      tags: ["css", "grid", "responsive"],
      status: "processing",
      views: 28,
    },
    {
      id: 4,
      title: "Node.js Best Practices 2024",
      url: "https://github.com/goldbergyoni/nodebestpractices",
      channel: "#nodejs",
      author: "Yoni Goldberg",
      sharedAt: "2 days ago",
      summary:
        "Comprehensive guide covering security, performance, and architecture patterns for Node.js applications in production.",
      tags: ["nodejs", "best-practices", "security"],
      status: "failed",
      views: 67,
    },
    {
      id: 5,
      title: "Building Scalable Microservices with Docker",
      url: "https://www.youtube.com/watch?v=example123",
      channel: "#general",
      author: "John Doe",
      sharedAt: "3 days ago",
      summary:
        "Complete tutorial on containerizing applications and orchestrating microservices architecture with Docker and Kubernetes.",
      tags: ["docker", "microservices", "devops"],
      status: "processed",
      views: 89,
    },
  ];

  const filteredLinks = links.filter(
    (link) =>
      link.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      link.summary.toLowerCase().includes(searchTerm.toLowerCase()) ||
      link.tags.some((tag) =>
        tag.toLowerCase().includes(searchTerm.toLowerCase())
      )
  );

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      processed: {
        color:
          "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
        text: "Processed",
      },
      processing: {
        color:
          "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400",
        text: "Processing",
      },
      failed: {
        color: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
        text: "Failed",
      },
      pending: {
        color:
          "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400",
        text: "Pending",
      },
    };

    const config =
      statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;

    return (
      <span
        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${config.color}`}
      >
        {config.text}
      </span>
    );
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
            summaries
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <button className="btn-secondary flex items-center space-x-2">
            <Filter className="w-4 h-4" />
            <span>Filter</span>
          </button>
        </div>
      </div>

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

      {/* Results Summary */}
      <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
        <span>
          Showing {filteredLinks.length} of {links.length} links
        </span>
        <div className="flex items-center space-x-4">
          <span>
            Processed: {links.filter((l) => l.status === "processed").length}
          </span>
          <span>
            Processing: {links.filter((l) => l.status === "processing").length}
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
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                    {link.title}
                  </h3>
                  {getStatusBadge(link.status)}
                </div>

                <p className="text-gray-600 dark:text-gray-300 mb-4 leading-relaxed">
                  {link.summary}
                </p>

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
                    <span>{link.sharedAt}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Eye className="w-4 h-4" />
                    <span>{link.views} views</span>
                  </div>
                </div>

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

                {/* Google Doc Integration Placeholder */}
                {link.status === "processed" && (
                  <div className="mt-4">
                    <button className="flex items-center space-x-1 px-3 py-1 text-sm bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-lg border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/30">
                      <ExternalLink className="w-4 h-4" />
                      <span>Create Google Doc</span>
                    </button>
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
