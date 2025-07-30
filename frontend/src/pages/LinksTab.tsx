import { useState, useMemo } from "react";
import {
  Search,
  Filter,
  ExternalLink,
  Clock,
  User,
  Hash,
  Eye,
  FileText,
  Download,
  ChevronDown,
  ChevronUp,
  Link2,
  Zap,
} from "lucide-react";

// Types for related articles
interface RelatedArticle {
  id: string;
  title: string;
  url: string;
  closenessScore: number; // 0-1, where 1 is most related
  reason: string; // Why it's related
  channel?: string;
  author?: string;
  contentType?: string;
}

// Types for our link data
interface LinkData {
  id: string;
  title: string;
  url: string;
  channel: string;
  author: string;
  sharedAt: string;
  summary?: string;
  tags?: string[];
  contentType?: string;
  views?: number;
  googleDocUrl?: string;
  lastUpdated: string;
  relatedArticles?: RelatedArticle[]; // AI-suggested related articles
}

interface FilterState {
  channels: string[];
  authors: string[];
  dateRange: {
    start: string;
    end: string;
  };
  contentTypes: string[];
  tags: string[];
}

// Advanced Filters Component
const AdvancedFilters = ({
  onFiltersChange,
  allLinks,
}: {
  onFiltersChange: (filters: FilterState) => void;
  allLinks: LinkData[];
}) => {
  const [filters, setFilters] = useState<FilterState>({
    channels: [],
    authors: [],
    dateRange: { start: "", end: "" },
    contentTypes: [],
    tags: [],
  });

  const [isOpen, setIsOpen] = useState(false);

  // Dynamically generate filter options from actual data
  const filterOptions = useMemo(() => {
    const channels = [...new Set(allLinks.map((link) => link.channel))].sort();
    const authors = [...new Set(allLinks.map((link) => link.author))].sort();
    const contentTypes = [
      ...new Set(
        allLinks.map((link) => link.contentType).filter(Boolean) as string[]
      ),
    ].sort();
    const allTags = allLinks.flatMap((link) => link.tags || []);
    const tagCounts = allTags.reduce((acc, tag) => {
      acc[tag] = (acc[tag] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const popularTags = Object.entries(tagCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 20) // Top 20 most used tags
      .map(([tag]) => tag);

    return {
      channels,
      authors,
      contentTypes,
      popularTags,
      tagCounts,
    };
  }, [allLinks]);

  const updateFilters = (key: keyof FilterState, value: any) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const addFilter = (category: keyof FilterState, item: string) => {
    if (category === "dateRange") return;

    const currentItems = filters[category] as string[];
    if (!currentItems.includes(item)) {
      updateFilters(category, [...currentItems, item]);
    }
  };

  const removeFilter = (category: keyof FilterState, item: string) => {
    if (category === "dateRange") return;

    const currentItems = filters[category] as string[];
    updateFilters(
      category,
      currentItems.filter((i) => i !== item)
    );
  };

  const clearAllFilters = () => {
    const emptyFilters: FilterState = {
      channels: [],
      authors: [],
      dateRange: { start: "", end: "" },
      contentTypes: [],
      tags: [],
    };
    setFilters(emptyFilters);
    onFiltersChange(emptyFilters);
  };

  const activeFilterCount = useMemo(() => {
    return (
      filters.channels.length +
      filters.authors.length +
      filters.contentTypes.length +
      filters.tags.length +
      (filters.dateRange.start || filters.dateRange.end ? 1 : 0)
    );
  }, [filters]);

  return (
    <div className="relative">
      {/* Filter Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-colors duration-200 ${
          activeFilterCount > 0
            ? "bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800 text-primary-700 dark:text-primary-300"
            : "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
        }`}
      >
        <Filter className="w-4 h-4" />
        <span>Filters</span>
        {activeFilterCount > 0 && (
          <span className="bg-primary-500 text-white text-xs rounded-full px-2 py-0.5 min-w-[20px] text-center">
            {activeFilterCount}
          </span>
        )}
      </button>

      {/* Active Filters Display */}
      {activeFilterCount > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {filters.channels.map((channel) => (
            <FilterTag
              key={`channel-${channel}`}
              label={channel}
              onRemove={() => removeFilter("channels", channel)}
            />
          ))}
          {filters.authors.map((author) => (
            <FilterTag
              key={`author-${author}`}
              label={author}
              onRemove={() => removeFilter("authors", author)}
            />
          ))}
          {filters.contentTypes.map((type) => (
            <FilterTag
              key={`type-${type}`}
              label={type}
              onRemove={() => removeFilter("contentTypes", type)}
            />
          ))}
          {filters.tags.map((tag) => (
            <FilterTag
              key={`tag-${tag}`}
              label={`#${tag}`}
              onRemove={() => removeFilter("tags", tag)}
            />
          ))}
          {(filters.dateRange.start || filters.dateRange.end) && (
            <FilterTag
              label={`${filters.dateRange.start || "Start"} - ${
                filters.dateRange.end || "End"
              }`}
              onRemove={() =>
                updateFilters("dateRange", { start: "", end: "" })
              }
            />
          )}
          <button
            onClick={clearAllFilters}
            className="text-xs text-gray-500 dark:text-gray-400 hover:text-red-500 dark:hover:text-red-400 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 hover:border-red-300 dark:hover:border-red-600"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Filter Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-96 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 p-4 max-h-96 overflow-y-auto">
          <div className="space-y-4">
            {/* Channels */}
            <SearchableFilterSection
              title="Channels"
              options={filterOptions.channels}
              selected={filters.channels}
              onAdd={(item) => addFilter("channels", item)}
              onRemove={(item) => removeFilter("channels", item)}
              searchPlaceholder="Search channels..."
              showCount={true}
              maxInitialItems={8}
            />

            {/* Authors */}
            <SearchableFilterSection
              title="Authors"
              options={filterOptions.authors}
              selected={filters.authors}
              onAdd={(item) => addFilter("authors", item)}
              onRemove={(item) => removeFilter("authors", item)}
              searchPlaceholder="Search authors..."
              showCount={true}
              maxInitialItems={8}
            />

            {/* Content Types */}
            <FilterSection
              title="Content Types"
              options={filterOptions.contentTypes}
              selected={filters.contentTypes}
              onAdd={(item) => addFilter("contentTypes", item)}
              onRemove={(item) => removeFilter("contentTypes", item)}
            />

            {/* Date Range */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                Date Range
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={filters.dateRange.start}
                  onChange={(e) =>
                    updateFilters("dateRange", {
                      ...filters.dateRange,
                      start: e.target.value,
                    })
                  }
                  className="input text-sm"
                  placeholder="Start date"
                />
                <input
                  type="date"
                  value={filters.dateRange.end}
                  onChange={(e) =>
                    updateFilters("dateRange", {
                      ...filters.dateRange,
                      end: e.target.value,
                    })
                  }
                  className="input text-sm"
                  placeholder="End date"
                />
              </div>
            </div>

            {/* Popular Tags */}
            <SearchableFilterSection
              title="Popular Tags"
              options={filterOptions.popularTags}
              selected={filters.tags}
              onAdd={(item) => addFilter("tags", item)}
              onRemove={(item) => removeFilter("tags", item)}
              searchPlaceholder="Search tags..."
              showCount={true}
              tagCounts={filterOptions.tagCounts}
              maxInitialItems={10}
            />
          </div>
        </div>
      )}
    </div>
  );
};

const FilterTag = ({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) => (
  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-200">
    {label}
    <button
      onClick={onRemove}
      className="ml-1 hover:text-primary-600 dark:hover:text-primary-400"
    >
      ×
    </button>
  </span>
);

const FilterSection = ({
  title,
  options,
  selected,
  onAdd,
  onRemove,
}: {
  title: string;
  options: string[];
  selected: string[];
  onAdd: (item: string) => void;
  onRemove: (item: string) => void;
}) => (
  <div>
    <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
      {title}
    </h4>
    <div className="flex flex-wrap gap-1">
      {options.map((option) => (
        <button
          key={option}
          onClick={() =>
            selected.includes(option) ? onRemove(option) : onAdd(option)
          }
          className={`px-2 py-1 text-xs rounded border transition-colors duration-200 ${
            selected.includes(option)
              ? "bg-primary-500 text-white border-primary-500"
              : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-200 dark:hover:bg-gray-600"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  </div>
);

// Enhanced searchable filter section for large lists
const SearchableFilterSection = ({
  title,
  options,
  selected,
  onAdd,
  onRemove,
  searchPlaceholder,
  showCount = false,
  tagCounts,
  maxInitialItems = 10,
}: {
  title: string;
  options: string[];
  selected: string[];
  onAdd: (item: string) => void;
  onRemove: (item: string) => void;
  searchPlaceholder: string;
  showCount?: boolean;
  tagCounts?: Record<string, number>;
  maxInitialItems?: number;
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [showAll, setShowAll] = useState(false);

  const filteredOptions = useMemo(() => {
    let filtered = options;

    if (searchTerm) {
      filtered = options.filter((option) =>
        option.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Show all if searching or if "Show All" is clicked
    if (searchTerm || showAll) {
      return filtered.slice(0, 50); // Max 50 to prevent performance issues
    }

    return filtered.slice(0, maxInitialItems);
  }, [options, searchTerm, showAll, maxInitialItems]);

  const hasMoreItems =
    !searchTerm && !showAll && options.length > maxInitialItems;

  return (
    <div>
      <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
        {title}{" "}
        {options.length > 0 && (
          <span className="text-gray-500">({options.length})</span>
        )}
      </h4>

      {/* Search input for large lists */}
      {options.length > maxInitialItems && (
        <div className="relative mb-2">
          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 w-3 h-3" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-7 pr-3 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
          />
        </div>
      )}

      <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto">
        {filteredOptions.map((option) => (
          <button
            key={option}
            onClick={() =>
              selected.includes(option) ? onRemove(option) : onAdd(option)
            }
            className={`px-2 py-1 text-xs rounded border transition-colors duration-200 flex items-center space-x-1 ${
              selected.includes(option)
                ? "bg-primary-500 text-white border-primary-500"
                : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-200 dark:hover:bg-gray-600"
            }`}
          >
            <span>{option}</span>
            {showCount && tagCounts && tagCounts[option] && (
              <span className="bg-gray-200 dark:bg-gray-600 text-xs rounded px-1">
                {tagCounts[option]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Show More/Less button */}
      {hasMoreItems && (
        <button
          onClick={() => setShowAll(true)}
          className="mt-2 text-xs text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300"
        >
          Show all {options.length} {title.toLowerCase()}
        </button>
      )}

      {showAll && !searchTerm && (
        <button
          onClick={() => setShowAll(false)}
          className="mt-2 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
        >
          Show less
        </button>
      )}

      {searchTerm && filteredOptions.length === 0 && (
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          No {title.toLowerCase()} found matching "{searchTerm}"
        </p>
      )}
    </div>
  );
};

// Google Doc Link Component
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
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const mockDocUrl = `https://docs.google.com/document/d/${Math.random()
        .toString(36)
        .substr(2, 9)}/edit`;
      onDocGenerated(mockDocUrl);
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
          disabled={isGenerating}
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

// Related Articles Component
const RelatedArticles = ({
  articles,
  isExpanded,
  onToggle,
}: {
  articles: RelatedArticle[];
  isExpanded: boolean;
  onToggle: () => void;
}) => {
  if (!articles || articles.length === 0) return null;

  const getClosenessColor = (score: number) => {
    if (score >= 0.8) return "text-green-600 dark:text-green-400";
    if (score >= 0.6) return "text-blue-600 dark:text-blue-400";
    if (score >= 0.4) return "text-yellow-600 dark:text-yellow-400";
    return "text-gray-600 dark:text-gray-400";
  };

  const getClosenessLabel = (score: number) => {
    if (score >= 0.8) return "Very Similar";
    if (score >= 0.6) return "Similar";
    if (score >= 0.4) return "Somewhat Related";
    return "Loosely Related";
  };

  return (
    <div className="mt-4 border-t border-gray-200 dark:border-gray-700 pt-4">
      <button
        onClick={onToggle}
        className="flex items-center justify-between w-full text-left p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
      >
        <div className="flex items-center space-x-2">
          <Link2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          <span className="font-medium text-gray-900 dark:text-white">
            Related Articles ({articles.length})
          </span>
          <span className="text-xs px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full">
            AI Suggested
          </span>
        </div>
        {isExpanded ? (
          <ChevronUp className="w-4 h-4 text-gray-500" />
        ) : (
          <ChevronDown className="w-4 h-4 text-gray-500" />
        )}
      </button>

      {isExpanded && (
        <div className="mt-3 space-y-3 pl-6">
          {articles
            .sort((a, b) => b.closenessScore - a.closenessScore) // Sort by closeness score
            .map((article) => (
              <div
                key={article.id}
                className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 border border-gray-200 dark:border-gray-600"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="font-medium text-gray-900 dark:text-white text-sm truncate">
                        {article.title}
                      </h4>
                      <div className="flex items-center space-x-1">
                        <Zap className="w-3 h-3 text-purple-500" />
                        <span
                          className={`text-xs font-medium ${getClosenessColor(
                            article.closenessScore
                          )}`}
                        >
                          {Math.round(article.closenessScore * 100)}%
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                      <strong>Why it's related:</strong> {article.reason}
                    </p>

                    <div className="flex items-center space-x-3 text-xs text-gray-500 dark:text-gray-400">
                      <span
                        className={`font-medium ${getClosenessColor(
                          article.closenessScore
                        )}`}
                      >
                        {getClosenessLabel(article.closenessScore)}
                      </span>
                      {article.channel && (
                        <span className="flex items-center space-x-1">
                          <Hash className="w-3 h-3" />
                          <span>{article.channel}</span>
                        </span>
                      )}
                      {article.author && (
                        <span className="flex items-center space-x-1">
                          <User className="w-3 h-3" />
                          <span>{article.author}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-3 flex items-center space-x-1 px-2 py-1 text-xs bg-white dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded border border-gray-300 dark:border-gray-500 hover:bg-gray-50 dark:hover:bg-gray-500 transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>View</span>
                  </a>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};

// Main LinksTab Component
const LinksTab = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedRelated, setExpandedRelated] = useState<Set<string>>(
    new Set()
  );
  const [filters, setFilters] = useState<FilterState>({
    channels: [],
    authors: [],
    dateRange: { start: "", end: "" },
    contentTypes: [],
    tags: [],
  });

  const toggleRelatedArticles = (linkId: string) => {
    setExpandedRelated((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(linkId)) {
        newSet.delete(linkId);
      } else {
        newSet.add(linkId);
      }
      return newSet;
    });
  };

  // Enhanced mock data with real-time status - expanded for demonstration
  const [links, setLinks] = useState<LinkData[]>([
    {
      id: "1",
      title: "React 19 Performance Improvements",
      url: "https://react.dev/blog/2024/04/25/react-19",
      channel: "#react-updates",
      author: "Dan Abramov",
      sharedAt: "2024-07-29T14:00:00Z",
      summary:
        "Comprehensive overview of React 19's new features including automatic batching, suspense improvements, and concurrent features that boost performance by up to 40%.",
      tags: ["react", "performance", "javascript", "frontend"],
      contentType: "documentation",
      views: 45,
      googleDocUrl: "https://docs.google.com/document/d/1abc123/edit",
      lastUpdated: "2024-07-29T14:05:00Z",
      relatedArticles: [
        {
          id: "rel_1_1",
          title: "React 18 vs React 19: Key Differences",
          url: "https://react.dev/blog/react-18-vs-19",
          closenessScore: 0.92,
          reason:
            "Compares React versions, focusing on performance improvements",
          channel: "#react-updates",
          author: "React Team",
          contentType: "article",
        },
        {
          id: "rel_1_2",
          title: "Optimizing React App Performance",
          url: "https://web.dev/react-performance",
          closenessScore: 0.87,
          reason: "Similar focus on React performance optimization techniques",
          channel: "#performance",
          author: "Google DevRel",
          contentType: "tutorial",
        },
        {
          id: "rel_1_3",
          title: "JavaScript Runtime Performance in 2024",
          url: "https://v8.dev/blog/performance-2024",
          closenessScore: 0.65,
          reason: "Related to JavaScript performance, affects React apps",
          channel: "#javascript",
          author: "V8 Team",
          contentType: "article",
        },
      ],
    },
    {
      id: "2",
      title: "TypeScript 5.0 Release Notes",
      url: "https://devblogs.microsoft.com/typescript/announcing-typescript-5-0/",
      channel: "#typescript-updates",
      author: "Microsoft TypeScript Team",
      sharedAt: "2024-07-29T09:00:00Z",
      summary:
        "TypeScript 5.0 introduces decorators, const type parameters, and improved bundle size. Major improvements to type inference and IDE performance.",
      tags: ["typescript", "release", "javascript", "types"],
      contentType: "article",
      views: 32,
      lastUpdated: "2024-07-29T09:08:00Z",
      relatedArticles: [
        {
          id: "rel_2_1",
          title: "TypeScript 4.9 to 5.0 Migration Guide",
          url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html",
          closenessScore: 0.95,
          reason: "Direct migration guide for upgrading to TypeScript 5.0",
          channel: "#typescript-updates",
          author: "TypeScript Team",
          contentType: "documentation",
        },
        {
          id: "rel_2_2",
          title: "Decorators in TypeScript 5.0: Complete Guide",
          url: "https://blog.logrocket.com/typescript-5-decorators-guide/",
          closenessScore: 0.88,
          reason:
            "Focuses on one of the major new features introduced in TypeScript 5.0",
          channel: "#typescript-tutorials",
          author: "LogRocket",
          contentType: "tutorial",
        },
        {
          id: "rel_2_3",
          title: "Performance Improvements in Modern TypeScript",
          url: "https://devblogs.microsoft.com/typescript/performance-improvements/",
          closenessScore: 0.75,
          reason:
            "Related to IDE performance improvements mentioned in 5.0 release",
          channel: "#typescript-performance",
          author: "Microsoft TypeScript Team",
          contentType: "article",
        },
      ],
    },
    {
      id: "3",
      title: "Advanced CSS Grid Techniques",
      url: "https://css-tricks.com/advanced-grid-techniques",
      channel: "#design-systems",
      author: "Sarah Chen",
      sharedAt: "2024-07-28T16:00:00Z",
      summary:
        "Deep dive into advanced CSS Grid features including subgrid, grid areas, and responsive layouts without media queries.",
      tags: ["css", "grid", "responsive", "design"],
      contentType: "tutorial",
      views: 28,
      lastUpdated: "2024-07-29T16:15:00Z",
    },
    {
      id: "4",
      title: "Node.js Best Practices 2024",
      url: "https://github.com/goldbergyoni/nodebestpractices",
      channel: "#backend-engineering",
      author: "Yoni Goldberg",
      sharedAt: "2024-07-27T10:00:00Z",
      summary:
        "Comprehensive guide covering security, performance, and architecture patterns for Node.js applications in production.",
      tags: ["nodejs", "best-practices", "security", "backend"],
      contentType: "repository",
      views: 67,
      lastUpdated: "2024-07-27T10:15:00Z",
    },
    {
      id: "5",
      title: "Building Scalable Microservices with Docker",
      url: "https://www.youtube.com/watch?v=example123",
      channel: "#devops-tools",
      author: "Alex Rodriguez",
      sharedAt: "2024-07-29T08:30:00Z",
      summary:
        "Complete tutorial on containerizing applications and orchestrating microservices architecture with Docker and Kubernetes.",
      tags: ["docker", "microservices", "devops", "kubernetes"],
      contentType: "video",
      views: 12,
      lastUpdated: "2024-07-29T08:30:00Z",
    },
    {
      id: "6",
      title: "Python FastAPI Performance Optimization",
      url: "https://fastapi.tiangolo.com/advanced/performance/",
      channel: "#python-web",
      author: "Sebastián Ramírez",
      sharedAt: "2024-07-26T15:20:00Z",
      summary:
        "Advanced techniques for optimizing FastAPI applications including async patterns, database connections, and caching strategies.",
      tags: ["python", "fastapi", "performance", "async"],
      contentType: "documentation",
      views: 89,
      lastUpdated: "2024-07-26T15:25:00Z",
    },
    {
      id: "7",
      title: "Machine Learning Model Deployment Strategies",
      url: "https://ml-ops.org/content/model-deployment",
      channel: "#ml-engineering",
      author: "Dr. Emma Watson",
      sharedAt: "2024-07-25T11:45:00Z",
      summary:
        "Comprehensive guide to deploying ML models in production with focus on MLOps, monitoring, and scalability.",
      tags: ["machine-learning", "mlops", "deployment", "python"],
      contentType: "article",
      views: 156,
      lastUpdated: "2024-07-25T12:00:00Z",
    },
    {
      id: "8",
      title: "Rust for Systems Programming",
      url: "https://doc.rust-lang.org/book/",
      channel: "#systems-programming",
      author: "Mozilla Rust Team",
      sharedAt: "2024-07-24T09:15:00Z",
      summary:
        "The official Rust programming language book covering ownership, borrowing, and memory safety concepts.",
      tags: ["rust", "systems", "memory-safety", "programming"],
      contentType: "documentation",
      views: 73,
      lastUpdated: "2024-07-24T09:20:00Z",
    },
    {
      id: "9",
      title: "GraphQL Schema Design Best Practices",
      url: "https://www.apollographql.com/blog/graphql-schema-design-building-evolvable-schemas/",
      channel: "#api-design",
      author: "Apollo GraphQL Team",
      sharedAt: "2024-07-23T14:30:00Z",
      summary:
        "Guidelines for designing maintainable and evolvable GraphQL schemas with real-world examples.",
      tags: ["graphql", "api-design", "schema", "best-practices"],
      contentType: "article",
      views: 94,
      lastUpdated: "2024-07-23T14:40:00Z",
    },
    {
      id: "10",
      title: "Kubernetes Security Hardening Guide",
      url: "https://kubernetes.io/docs/concepts/security/",
      channel: "#k8s-security",
      author: "CNCF Security Team",
      sharedAt: "2024-07-22T16:45:00Z",
      summary:
        "Comprehensive security guide for Kubernetes clusters including RBAC, network policies, and pod security standards.",
      tags: ["kubernetes", "security", "devops", "cloud-native"],
      contentType: "documentation",
      views: 203,
      lastUpdated: "2024-07-22T17:00:00Z",
    },
    {
      id: "11",
      title: "Vue 3 Composition API Deep Dive",
      url: "https://vuejs.org/guide/extras/composition-api-faq.html",
      channel: "#vue-development",
      author: "Evan You",
      sharedAt: "2024-07-21T10:20:00Z",
      summary:
        "In-depth exploration of Vue 3's Composition API, reactivity system, and advanced patterns for large applications.",
      tags: ["vue", "composition-api", "javascript", "frontend"],
      contentType: "documentation",
      views: 127,
      lastUpdated: "2024-07-21T10:35:00Z",
    },
    {
      id: "12",
      title: "PostgreSQL Performance Tuning Workshop",
      url: "https://www.postgresql.org/docs/current/performance-tips.html",
      channel: "#database-optimization",
      author: "PostgreSQL Core Team",
      sharedAt: "2024-07-20T13:15:00Z",
      summary:
        "Advanced PostgreSQL performance optimization techniques including indexing strategies, query optimization, and configuration tuning.",
      tags: ["postgresql", "database", "performance", "sql"],
      contentType: "documentation",
      views: 178,
      lastUpdated: "2024-07-20T13:25:00Z",
    },
  ]);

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
        matchesContentType &&
        matchesTags &&
        matchesDateRange
      );
    });
  }, [links, searchTerm, filters]);

  const handleGoogleDocGenerated = (linkId: string, docUrl: string) => {
    setLinks((prevLinks) =>
      prevLinks.map((link) =>
        link.id === linkId ? { ...link, googleDocUrl: docUrl } : link
      )
    );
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
          <button className="btn-secondary flex items-center space-x-2">
            <Download className="w-4 h-4" />
            <span>Export</span>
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

      {/* Advanced Filters */}
      <AdvancedFilters onFiltersChange={setFilters} allLinks={links} />

      {/* Results Summary */}
      <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
        <span>
          Showing {filteredLinks.length} of {links.length} links
        </span>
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
                </div>

                {link.summary && (
                  <p className="text-gray-600 dark:text-gray-300 mb-4 leading-relaxed">
                    {link.summary}
                  </p>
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
                  {link.views && (
                    <div className="flex items-center space-x-1">
                      <Eye className="w-4 h-4" />
                      <span>{link.views} views</span>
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
                <div className="mt-4">
                  <GoogleDocLink
                    link={link}
                    onDocGenerated={(docUrl) =>
                      handleGoogleDocGenerated(link.id, docUrl)
                    }
                  />
                </div>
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

            {/* Related Articles Section - Full Width */}
            {link.relatedArticles && link.relatedArticles.length > 0 && (
              <RelatedArticles
                articles={link.relatedArticles}
                isExpanded={expandedRelated.has(link.id)}
                onToggle={() => toggleRelatedArticles(link.id)}
              />
            )}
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

export default LinksTab;
