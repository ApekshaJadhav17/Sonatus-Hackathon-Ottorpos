import { useState, useMemo } from "react";
import {
  Search,
  Calendar,
  Clock,
  User,
  ExternalLink,
  Eye,
  Download,
  Filter,
} from "lucide-react";
import { useUpcomingEvents } from "../hooks/useApi";

// Types for our event data
interface EventData {
  event_id: string;
  name: string;
  description: string;
  start_time: string;
  end_time: string;
  sharer: string;
  slack_link?: string;
}

interface FilterState {
  sharers: string[];
  dateRange: {
    start: string;
    end: string;
  };
}

// Advanced Filters Component for Events
const EventsAdvancedFilters = ({
  onFiltersChange,
  allEvents,
}: {
  onFiltersChange: (filters: FilterState) => void;
  allEvents: EventData[];
}) => {
  const [filters, setFilters] = useState<FilterState>({
    sharers: [],
    dateRange: { start: "", end: "" },
  });

  const [isOpen, setIsOpen] = useState(false);

  // Dynamically generate filter options from actual data
  const filterOptions = useMemo(() => {
    const sharers = [...new Set(allEvents.map((event) => event.sharer))].sort();
    return { sharers };
  }, [allEvents]);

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
      sharers: [],
      dateRange: { start: "", end: "" },
    };
    setFilters(emptyFilters);
    onFiltersChange(emptyFilters);
  };

  const activeFilterCount = useMemo(() => {
    return (
      filters.sharers.length +
      (filters.dateRange.start || filters.dateRange.end ? 1 : 0)
    );
  }, [filters]);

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
      <div className="space-y-2">
        {/* Selected items */}
        {selected.map((item) => (
          <div
            key={item}
            className="flex items-center justify-between bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-2 py-1 rounded text-xs"
          >
            <span>{item}</span>
            <button
              onClick={() => onRemove(item)}
              className="text-blue-500 hover:text-blue-700 ml-2"
            >
              ×
            </button>
          </div>
        ))}
        {/* Available options */}
        <div className="max-h-32 overflow-y-auto space-y-1">
          {options
            .filter((option) => !selected.includes(option))
            .map((option) => (
              <button
                key={option}
                onClick={() => onAdd(option)}
                className="block w-full text-left px-2 py-1 text-xs rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
              >
                {option}
              </button>
            ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
            Advanced Filters
          </h3>
          {activeFilterCount > 0 && (
            <span className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-xs px-2 py-1 rounded-full">
              {activeFilterCount}
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {activeFilterCount > 0 && (
            <button
              onClick={clearAllFilters}
              className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            >
              Clear all
            </button>
          )}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            {isOpen ? "−" : "+"}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Organizers */}
          <FilterSection
            title="Event Organizers"
            options={filterOptions.sharers}
            selected={filters.sharers}
            onAdd={(item) => addFilter("sharers", item)}
            onRemove={(item) => removeFilter("sharers", item)}
          />

          {/* Date Range */}
          <div>
            <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
              Event Date Range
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
        </div>
      )}
    </div>
  );
};

const EventsTab = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState<FilterState>({
    sharers: [],
    dateRange: { start: "", end: "" },
  });

  // Get real data from API
  const { data: apiEvents, isLoading, error, refetch } = useUpcomingEvents();

  // Transform API data to match frontend format
  const events: EventData[] = apiEvents
    ? (apiEvents as any[]).map((event: any) => ({
        event_id: event.event_id,
        name: event.name,
        description: event.description,
        start_time: event.start_time,
        end_time: event.end_time,
        sharer: event.sharer,
        slack_link: event.slack_link,
      }))
    : [];

  // Apply filters and search
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      // Search filter
      const matchesSearch =
        !searchTerm ||
        event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.sharer.toLowerCase().includes(searchTerm.toLowerCase());

      // Sharer filter
      const matchesSharer =
        filters.sharers.length === 0 || filters.sharers.includes(event.sharer);

      // Date range filter
      const eventDate = new Date(event.start_time);
      const matchesDateRange =
        (!filters.dateRange.start ||
          eventDate >= new Date(filters.dateRange.start)) &&
        (!filters.dateRange.end ||
          eventDate <= new Date(filters.dateRange.end));

      return matchesSearch && matchesSharer && matchesDateRange;
    });
  }, [events, searchTerm, filters]);

  // Handle loading and error states
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading events...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-400">
          Error loading events: {(error as any)?.message || "Unknown error"}
        </div>
      </div>
    );
  }

  const formatEventDate = (dateTimeString: string) => {
    // Handle the MM/DD HH:MM format from the API
    if (dateTimeString.includes("/")) {
      const [datePart, timePart] = dateTimeString.split(" ");
      const [month, day] = datePart.split("/");
      const [hour, minute] = timePart.split(":");

      const currentYear = new Date().getFullYear();
      const date = new Date(
        currentYear,
        parseInt(month) - 1,
        parseInt(day),
        parseInt(hour),
        parseInt(minute)
      );

      return {
        date: date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        time: date.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }),
      };
    } else {
      // Handle ISO date format if API returns it
      const date = new Date(dateTimeString);
      return {
        date: date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        time: date.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }),
      };
    }
  };

  const getEventStatus = (startTime: string, endTime: string) => {
    const now = new Date();
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (now < start) return { status: "upcoming", color: "blue" };
    if (now >= start && now <= end)
      return { status: "ongoing", color: "green" };
    return { status: "completed", color: "gray" };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Upcoming Events
          </h1>
          <p className="mt-1 text-gray-500 dark:text-gray-400">
            Stay updated with upcoming team events and activities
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
          placeholder="Search events by name, description, or organizer..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input pl-10 w-full"
        />
      </div>

      {/* Advanced Filters */}
      <EventsAdvancedFilters onFiltersChange={setFilters} allEvents={events} />

      {/* Results Summary */}
      <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
        <span>
          Showing {filteredEvents.length} of {events.length} events
        </span>
      </div>

      {/* Events List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredEvents.length > 0 ? (
          filteredEvents.map((event) => {
            const startDateTime = formatEventDate(event.start_time);
            const endDateTime = formatEventDate(event.end_time);
            const status = getEventStatus(event.start_time, event.end_time);

            return (
              <div
                key={event.event_id}
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow duration-200"
              >
                <div className="flex flex-col h-full">
                  {/* Event header */}
                  <div className="mb-3">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                        {event.name}
                      </h3>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium bg-${status.color}-100 text-${status.color}-800 dark:bg-${status.color}-900 dark:text-${status.color}-200 whitespace-nowrap ml-2`}
                      >
                        {status.status}
                      </span>
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <User className="w-4 h-4 mr-1" />
                      <span>Organized by {event.sharer}</span>
                    </div>
                  </div>

                  {/* Event description */}
                  <p className="text-gray-600 dark:text-gray-300 mb-4 flex-grow">
                    {event.description}
                  </p>

                  {/* Event timing */}
                  <div className="space-y-2 text-sm text-gray-500 dark:text-gray-400 mb-4">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {startDateTime.date} - {endDateTime.date}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className="w-4 h-4" />
                      <span>
                        {startDateTime.time} - {endDateTime.time}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-3 mt-auto">
                    {event.slack_link && (
                      <a
                        href={event.slack_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary flex items-center space-x-2 text-sm"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>View in Slack</span>
                      </a>
                    )}
                    <button className="btn-secondary flex items-center space-x-2 text-sm">
                      <Eye className="w-4 h-4" />
                      <span>View Details</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full">
            <div className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No upcoming events
              </h3>
              <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                {events.length === 0
                  ? "No events have been scheduled yet. Check back later for upcoming team events and activities."
                  : "No events found matching your search criteria."}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EventsTab;
