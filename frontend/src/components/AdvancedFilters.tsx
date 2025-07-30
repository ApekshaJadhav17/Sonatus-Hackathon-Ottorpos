import { useState, useMemo } from "react";
import { Filter, X } from "lucide-react";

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

const AdvancedFilters = ({
  onFiltersChange,
}: {
  onFiltersChange: (filters: FilterState) => void;
}) => {
  const [filters, setFilters] = useState<FilterState>({
    channels: [],
    authors: [],
    dateRange: { start: "", end: "" },
    status: [],
    contentTypes: [],
    tags: [],
  });

  const [isOpen, setIsOpen] = useState(false);

  // Available filter options (would come from API)
  const filterOptions = {
    channels: ["#coding", "#resources", "#docs", "#design", "#general"],
    authors: ["John Doe", "Jane Smith", "Mike Johnson", "Alice Brown"],
    statuses: ["processed", "processing", "failed", "pending"],
    contentTypes: ["video", "documentation", "repository", "article", "image"],
    popularTags: ["react", "javascript", "python", "tutorial", "documentation"],
  };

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
      status: [],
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
      filters.status.length +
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
          {filters.status.map((status) => (
            <FilterTag
              key={`status-${status}`}
              label={status}
              onRemove={() => removeFilter("status", status)}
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
        <div className="absolute top-full left-0 mt-2 w-96 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 p-4">
          <div className="space-y-4">
            {/* Channels */}
            <FilterSection
              title="Channels"
              options={filterOptions.channels}
              selected={filters.channels}
              onAdd={(item) => addFilter("channels", item)}
              onRemove={(item) => removeFilter("channels", item)}
            />

            {/* Authors */}
            <FilterSection
              title="Authors"
              options={filterOptions.authors}
              selected={filters.authors}
              onAdd={(item) => addFilter("authors", item)}
              onRemove={(item) => removeFilter("authors", item)}
            />

            {/* Status */}
            <FilterSection
              title="Status"
              options={filterOptions.statuses}
              selected={filters.status}
              onAdd={(item) => addFilter("status", item)}
              onRemove={(item) => removeFilter("status", item)}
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
            <FilterSection
              title="Popular Tags"
              options={filterOptions.popularTags}
              selected={filters.tags}
              onAdd={(item) => addFilter("tags", item)}
              onRemove={(item) => removeFilter("tags", item)}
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
      <X className="w-3 h-3" />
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

export default AdvancedFilters;
