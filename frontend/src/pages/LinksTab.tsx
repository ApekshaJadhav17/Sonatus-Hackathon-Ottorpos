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
import { useLinks } from "../hooks/useApi";
import { getSimilarLinks, getLinks } from "../services/api";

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
const GoogleDocLink = ({ link }: { link: LinkData }) => {
  // Determine the state based on summary_link
  const getDocState = () => {
    if (link.googleDocUrl && link.googleDocUrl.trim() !== "") {
      return "ready"; // Google Doc is ready
    } else {
      return "generating"; // Google Doc is being generated (summary_link is null)
    }
  };

  const docState = getDocState();

  return (
    <div className="flex items-center space-x-2">
      {docState === "ready" ? (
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
        <div className="flex items-center space-x-1 px-3 py-1 text-sm bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300 rounded-lg border border-yellow-200 dark:border-yellow-800">
          <span>Generating Google Doc...</span>
        </div>
      )}
    </div>
  );
};

// Related Articles Component
const RelatedArticles = ({
  articles,
  isExpanded,
  onToggle,
  isLoading = false,
}: {
  articles: RelatedArticle[];
  isExpanded: boolean;
  onToggle: () => void;
  isLoading?: boolean;
}) => {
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
            {articles && articles.length > 0
              ? `Related Articles (${articles.length})`
              : "Find Similar Articles"}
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
          {isLoading ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <div className="flex flex-col items-center space-y-2">
                <Zap className="w-8 h-8 text-purple-500 animate-pulse" />
                <p className="text-sm">Finding similar articles...</p>
                <p className="text-xs">AI is analyzing content similarity</p>
              </div>
            </div>
          ) : articles && articles.length > 0 ? (
            articles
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
              ))
          ) : (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <div className="flex flex-col items-center space-y-2">
                <Link2 className="w-8 h-8 text-gray-400" />
                <p className="text-sm">No similar articles found</p>
                <p className="text-xs">
                  This content appears to be unique in your collection
                </p>
              </div>
            </div>
          )}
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
  const [similarLinksData, setSimilarLinksData] = useState<
    Record<string, RelatedArticle[]>
  >({});
  const [loadingSimilar, setLoadingSimilar] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<FilterState>({
    channels: [],
    authors: [],
    dateRange: { start: "", end: "" },
    contentTypes: [],
    tags: [],
  });

  const fetchSimilarLinks = async (linkId: string) => {
    if (similarLinksData[linkId] || loadingSimilar.has(linkId)) {
      return; // Already cached or loading
    }

    setLoadingSimilar((prev) => new Set([...prev, linkId]));

    try {
      // Get similar links (returns array of [link_id, similarity_score] tuples)
      const similarData = (await getSimilarLinks(linkId)) as [string, number][];

      // Transform the similarity data into RelatedArticle format
      const relatedArticles: RelatedArticle[] = [];

      for (const [similarLinkId, similarityScore] of similarData) {
        try {
          // Get metadata for each similar link
          const metadata = await getLinks(); // Get all links
          const similarLinkMetadata = (metadata as any[]).find(
            (link: any) => link.link_id === similarLinkId
          );

          if (similarLinkMetadata) {
            relatedArticles.push({
              id: similarLinkId,
              title: similarLinkMetadata.title || "Untitled Link",
              url: similarLinkMetadata.url,
              closenessScore: similarityScore,
              reason: `${Math.round(
                similarityScore * 100
              )}% content similarity based on AI analysis`,
              channel: similarLinkMetadata.published_to,
              author: similarLinkMetadata.sharer,
              contentType: "article",
            });
          }
        } catch (error) {
          console.error(
            `Failed to fetch metadata for similar link ${similarLinkId}:`,
            error
          );
        }
      }

      setSimilarLinksData((prev) => ({
        ...prev,
        [linkId]: relatedArticles,
      }));
    } catch (error) {
      console.error("Failed to fetch similar links:", error);
    } finally {
      setLoadingSimilar((prev) => {
        const newSet = new Set(prev);
        newSet.delete(linkId);
        return newSet;
      });
    }
  };

  const toggleRelatedArticles = (linkId: string) => {
    setExpandedRelated((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(linkId)) {
        newSet.delete(linkId);
      } else {
        newSet.add(linkId);
        // Fetch similar links when expanding
        fetchSimilarLinks(linkId);
      }
      return newSet;
    });
  };

  // Get real data from API
  const { data: apiLinks, isLoading, error, refetch } = useLinks();

  // Transform API data to match frontend format
  const links = apiLinks
    ? (apiLinks as any[]).map((link: any) => ({
        id: link.link_id,
        title: link.title || "Untitled Link",
        url: link.url,
        channel: link.published_to,
        author: link.sharer,
        sharedAt: link.time_published,
        summary: "",
        tags: link.tags || [],
        contentType: "article",
        views: Math.floor(Math.random() * 200),
        googleDocUrl: link.summary_link,
        lastUpdated: link.time_published,
        relatedArticles: similarLinksData[link.link_id] || [],
      }))
    : [];

  // Apply filters and search (moved before early returns to ensure hooks are always called in same order)
  const filteredLinks = useMemo(() => {
    return links.filter((link) => {
      // Search filter
      const matchesSearch =
        !searchTerm ||
        link.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (link.summary &&
          link.summary.toLowerCase().includes(searchTerm.toLowerCase())) ||
        link.tags?.some((tag: string) =>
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

  // Handle loading and error states (after all hooks have been called)
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading links...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-400">
          Error loading links: {(error as any)?.message || "Unknown error"}
        </div>
      </div>
    );
  }

  // TODO: Handle Google Doc generation through API updates
  // const handleGoogleDocGenerated = (linkId: string, docUrl: string) => {
  //   // This would need to be an API call to update the backend
  //   console.log('Google Doc generated for link:', linkId, docUrl);
  // };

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
            onClick={() => refetch()}
            className="btn-secondary flex items-center space-x-2"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <span>Refresh</span>
          </button>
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
                    {link.tags.map((tag: string) => (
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
                  <GoogleDocLink link={link} />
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
            <RelatedArticles
              articles={link.relatedArticles}
              isExpanded={expandedRelated.has(link.id)}
              onToggle={() => toggleRelatedArticles(link.id)}
              isLoading={loadingSimilar.has(link.id)}
            />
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
