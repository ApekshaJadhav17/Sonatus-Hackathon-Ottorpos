import { Link, Users, Activity, TrendingUp, Calendar } from "lucide-react";

const Dashboard = () => {
  // Mock data - will be replaced with API calls
  const stats = {
    totalLinks: 1087,
    processedLinks: 983,
    pendingLinks: 104,
    channels: 12,
  };

  const recentLinks = [
    {
      id: 1,
      url: "https://youtube.com/watch?v=dQw4w9WgXcQ",
      title: "React Best Practices 2024",
      channel: "#coding",
      author: "John Doe",
      status: "processed",
      createdAt: "2 hours ago",
      type: "video",
    },
    {
      id: 2,
      url: "https://github.com/facebook/react",
      title: "React Repository",
      channel: "#resources",
      author: "Jane Smith",
      status: "processing",
      createdAt: "5 hours ago",
      type: "repository",
    },
    {
      id: 3,
      url: "https://nextjs.org/docs",
      title: "Next.js Documentation",
      channel: "#docs",
      author: "Mike Johnson",
      status: "processed",
      createdAt: "1 day ago",
      type: "documentation",
    },
  ];

  const quickActions = [
    {
      title: "Create a collector policy",
      description:
        "Select from different trigger conditions and data capture types to create your own data collection policy.",
      action: "Create policy",
      icon: Activity,
    },
    {
      title: "Add new channel",
      description:
        "Connect a new Slack channel to start collecting and organizing links.",
      action: "Add channel",
      icon: Users,
    },
    {
      title: "View analytics",
      description:
        "Analyze link sharing patterns and content engagement across your organization.",
      action: "View analytics",
      icon: TrendingUp,
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "processed":
        return "text-green-400 bg-green-400/10";
      case "processing":
        return "text-yellow-400 bg-yellow-400/10";
      case "failed":
        return "text-red-400 bg-red-400/10";
      default:
        return "text-gray-400 bg-gray-400/10";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "video":
        return "🎥";
      case "repository":
        return "📁";
      case "documentation":
        return "📚";
      default:
        return "🔗";
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-text-primary mb-2">
            Welcome, Apeksha
          </h1>
          <p className="text-dark-text-secondary">
            Here's what's happening with your link management today.
          </p>
        </div>
        <div className="w-16 h-16 bg-primary-600/20 rounded-lg flex items-center justify-center">
          <span className="text-2xl">👋</span>
        </div>
      </div>

      {/* Platform Overview */}
      <div>
        <h2 className="text-lg font-semibold text-dark-text-primary mb-4">
          Platform overview
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="stat-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="metric-label">Total links</p>
                <p className="metric-value">
                  {stats.totalLinks.toLocaleString()}
                </p>
              </div>
              <div className="w-12 h-12 bg-primary-600/20 rounded-lg flex items-center justify-center">
                <Link className="w-6 h-6 text-primary-400" />
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="metric-label">Processed links</p>
                <p className="metric-value">{stats.processedLinks}</p>
              </div>
              <div className="w-12 h-12 bg-green-600/20 rounded-lg flex items-center justify-center">
                <Activity className="w-6 h-6 text-green-400" />
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="metric-label">Pending links</p>
                <p className="metric-value">{stats.pendingLinks}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-600/20 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-yellow-400" />
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="metric-label">Active channels</p>
                <p className="metric-value">{stats.channels}</p>
              </div>
              <div className="w-12 h-12 bg-purple-600/20 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-purple-400" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-dark-text-primary mb-4">
          Quick actions
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {quickActions.map((action, index) => {
            const Icon = action.icon;
            return (
              <div key={index} className="card p-6">
                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 bg-primary-600/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5 text-primary-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-dark-text-primary mb-2">
                      {action.title}
                    </h3>
                    <p className="text-sm text-dark-text-secondary mb-4">
                      {action.description}
                    </p>
                    <button className="btn-primary text-sm">
                      {action.action}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Links */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-dark-text-primary">
            Recent links
          </h2>
          <button className="text-primary-400 hover:text-primary-300 text-sm font-medium">
            View all links →
          </button>
        </div>
        <div className="card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-border">
                  <th className="text-left py-3 px-4 font-medium text-dark-text-secondary text-sm">
                    Link
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-dark-text-secondary text-sm">
                    Channel
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-dark-text-secondary text-sm">
                    Author
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-dark-text-secondary text-sm">
                    Status
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-dark-text-secondary text-sm">
                    Created
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentLinks.map((link) => (
                  <tr
                    key={link.id}
                    className="border-b border-dark-border last:border-b-0"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        <span className="text-lg">
                          {getTypeIcon(link.type)}
                        </span>
                        <div>
                          <p className="font-medium text-dark-text-primary">
                            {link.title}
                          </p>
                          <p className="text-sm text-dark-text-muted truncate max-w-xs">
                            {link.url}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-dark-text-secondary">
                        {link.channel}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-dark-text-secondary">
                        {link.author}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                          link.status
                        )}`}
                      >
                        {link.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-dark-text-secondary">
                        {link.createdAt}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
