import {
  BarChart3,
  TrendingUp,
  Users,
  Link,
  Calendar,
  Activity,
} from "lucide-react";

const Analytics = () => {
  // Mock analytics data
  const analytics = {
    totalLinks: 1087,
    weeklyGrowth: 12.5,
    topChannels: [
      { name: "#coding", count: 245, percentage: 22.5 },
      { name: "#resources", count: 189, percentage: 17.4 },
      { name: "#docs", count: 156, percentage: 14.3 },
      { name: "#design", count: 134, percentage: 12.3 },
      { name: "#general", count: 98, percentage: 9.0 },
    ],
    topContributors: [
      { name: "John Doe", count: 45, avatar: "JD" },
      { name: "Jane Smith", count: 38, avatar: "JS" },
      { name: "Mike Johnson", count: 32, avatar: "MJ" },
      { name: "Alice Brown", count: 28, avatar: "AB" },
      { name: "Bob Wilson", count: 24, avatar: "BW" },
    ],
    contentTypes: [
      { type: "Video", count: 387, percentage: 35.6, color: "bg-blue-500" },
      {
        type: "Documentation",
        count: 298,
        percentage: 27.4,
        color: "bg-green-500",
      },
      {
        type: "Repository",
        count: 245,
        percentage: 22.5,
        color: "bg-purple-500",
      },
      { type: "Article", count: 157, percentage: 14.4, color: "bg-yellow-500" },
    ],
    weeklyData: [
      { day: "Mon", links: 45 },
      { day: "Tue", links: 62 },
      { day: "Wed", links: 38 },
      { day: "Thu", links: 71 },
      { day: "Fri", links: 85 },
      { day: "Sat", links: 23 },
      { day: "Sun", links: 15 },
    ],
  };

  const maxWeeklyLinks = Math.max(...analytics.weeklyData.map((d) => d.links));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-text-primary mb-2">
            Analytics
          </h1>
          <p className="text-dark-text-secondary">
            Insights into link sharing patterns and content engagement
          </p>
        </div>
        <div className="flex items-center space-x-2 text-sm text-dark-text-secondary">
          <Calendar className="w-4 h-4" />
          <span>Last 30 days</span>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="metric-label">Total Links</p>
              <p className="metric-value">
                {analytics.totalLinks.toLocaleString()}
              </p>
              <div className="flex items-center mt-2">
                <TrendingUp className="w-3 h-3 text-green-400 mr-1" />
                <span className="text-xs text-green-400">
                  +{analytics.weeklyGrowth}% this week
                </span>
              </div>
            </div>
            <div className="w-12 h-12 bg-primary-600/20 rounded-lg flex items-center justify-center">
              <Link className="w-6 h-6 text-primary-400" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="metric-label">Active Channels</p>
              <p className="metric-value">{analytics.topChannels.length}</p>
              <p className="text-xs text-dark-text-muted mt-2">
                Across organization
              </p>
            </div>
            <div className="w-12 h-12 bg-green-600/20 rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-green-400" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="metric-label">Top Contributor</p>
              <p className="metric-value">
                {analytics.topContributors[0].count}
              </p>
              <p className="text-xs text-dark-text-muted mt-2">
                {analytics.topContributors[0].name}
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-600/20 rounded-lg flex items-center justify-center">
              <Activity className="w-6 h-6 text-purple-400" />
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="metric-label">This Week</p>
              <p className="metric-value">
                {analytics.weeklyData.reduce((sum, d) => sum + d.links, 0)}
              </p>
              <p className="text-xs text-dark-text-muted mt-2">Links shared</p>
            </div>
            <div className="w-12 h-12 bg-yellow-600/20 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-yellow-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Activity Chart */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-dark-text-primary mb-6">
            Weekly Activity
          </h3>
          <div className="space-y-4">
            {analytics.weeklyData.map((day, index) => (
              <div key={index} className="flex items-center space-x-4">
                <span className="text-sm text-dark-text-secondary w-8">
                  {day.day}
                </span>
                <div className="flex-1 bg-gray-800 rounded-full h-2 relative">
                  <div
                    className="bg-primary-500 h-2 rounded-full"
                    style={{ width: `${(day.links / maxWeeklyLinks) * 100}%` }}
                  />
                </div>
                <span className="text-sm text-dark-text-primary w-8 text-right">
                  {day.links}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Content Types */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-dark-text-primary mb-6">
            Content Types
          </h3>
          <div className="space-y-4">
            {analytics.contentTypes.map((type, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${type.color}`} />
                  <span className="text-sm text-dark-text-primary">
                    {type.type}
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-dark-text-secondary">
                    {type.percentage}%
                  </span>
                  <span className="text-sm text-dark-text-primary font-medium">
                    {type.count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Channels and Contributors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Channels */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-dark-text-primary mb-6">
            Top Channels
          </h3>
          <div className="space-y-4">
            {analytics.topChannels.map((channel, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-primary-600/20 rounded-lg flex items-center justify-center">
                    <span className="text-xs font-medium text-primary-400">
                      #{index + 1}
                    </span>
                  </div>
                  <span className="text-sm text-dark-text-primary font-medium">
                    {channel.name}
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-24 bg-gray-800 rounded-full h-2 relative">
                    <div
                      className="bg-primary-500 h-2 rounded-full"
                      style={{ width: `${channel.percentage * 4}%` }}
                    />
                  </div>
                  <span className="text-sm text-dark-text-primary font-medium w-8 text-right">
                    {channel.count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Contributors */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-dark-text-primary mb-6">
            Top Contributors
          </h3>
          <div className="space-y-4">
            {analytics.topContributors.map((contributor, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-purple-500 rounded-full flex items-center justify-center">
                    <span className="text-xs font-medium text-white">
                      {contributor.avatar}
                    </span>
                  </div>
                  <span className="text-sm text-dark-text-primary font-medium">
                    {contributor.name}
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-24 bg-gray-800 rounded-full h-2 relative">
                    <div
                      className="bg-gradient-to-r from-primary-500 to-purple-500 h-2 rounded-full"
                      style={{
                        width: `${
                          (contributor.count /
                            analytics.topContributors[0].count) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                  <span className="text-sm text-dark-text-primary font-medium w-8 text-right">
                    {contributor.count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Share Feedback */}
      <div className="card p-6 bg-gradient-to-r from-primary-900/20 to-purple-900/20 border-primary-500/20">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-dark-text-primary mb-2">
              Share feedback
            </h3>
            <p className="text-dark-text-secondary">
              We welcome your ideas! Tell us how we are doing and submit your
              feedback and suggestions.
            </p>
          </div>
          <button className="btn-primary whitespace-nowrap ml-4">
            Share feedback
          </button>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
