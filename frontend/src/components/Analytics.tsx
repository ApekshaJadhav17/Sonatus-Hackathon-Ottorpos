import React, { useEffect, useRef, useState, useMemo } from "react";
import * as d3 from "d3";
import { useLinks, usePairwiseCloseness } from "../hooks/useApi";
import { getSimilarLinks } from "../services/api";

// Export interface for use in other components
export interface RelatedArticle {
  id: string;
  title: string;
  url: string;
  closenessScore: number;
  reason: string;
  channel?: string;
  author?: string;
  contentType?: string;
}

interface LinkNode {
  id: string;
  title: string;
  url: string;
  channel: string;
  author: string;
  contentType: string;
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
  count?: number; // For aggregated stats
}

interface LinkConnection {
  source: string | LinkNode;
  target: string | LinkNode;
  closenessScore: number;
  reason: string;
}

interface GraphData {
  nodes: LinkNode[];
  links: LinkConnection[];
}

// Mock data representing the link relationships from LinksTab
const Analytics: React.FC = () => {
  console.log("Analytics component is rendering");

  // Add a test to see if the component renders at all
  if (true) {
    console.log("Analytics: Basic test render");
  }

  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedNode, setSelectedNode] = useState<LinkNode | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [minScore, setMinScore] = useState(0.1); // Lower default to show more connections
  const [layoutType, setLayoutType] = useState<
    "force" | "circular" | "hierarchical"
  >("force");

  // Get real data from APIs - ALWAYS call hooks in the same order
  const {
    data: apiLinks,
    isLoading: linksLoading,
    error: linksError,
  } = useLinks();
  const {
    data: pairwiseData,
    isLoading: pairwiseLoading,
    error: pairwiseError,
  } = usePairwiseCloseness();

  console.log("Analytics component state:", {
    linksLoading,
    pairwiseLoading,
    linksError,
    pairwiseError,
    apiLinks: !!apiLinks,
    pairwiseData: !!pairwiseData,
  });

  // Transform API data into graph format - ALWAYS call useMemo
  const data = useMemo(() => {
    if (!apiLinks || !pairwiseData) {
      console.log("Analytics: Missing data", {
        apiLinks: !!apiLinks,
        pairwiseData: !!pairwiseData,
      });
      return { nodes: [], links: [] };
    }

    console.log("Analytics: Raw data", {
      linksCount: (apiLinks as any[]).length,
      pairwiseCount: Array.isArray(pairwiseData)
        ? pairwiseData.length
        : "Not an array",
      pairwiseSample: Array.isArray(pairwiseData)
        ? pairwiseData.slice(0, 2)
        : pairwiseData,
    });

    // Transform links to nodes
    const nodes: LinkNode[] = (apiLinks as any[]).map((link: any) => {
      // Determine content type based on URL or API field
      let contentType = "article"; // default

      if (link.content_type) {
        contentType = link.content_type;
      } else if (link.url) {
        // Auto-detect based on URL patterns
        const url = link.url.toLowerCase();
        if (url.includes("youtube.com") || url.includes("youtu.be")) {
          contentType = "video";
        } else if (url.includes("docs.") || url.includes("documentation")) {
          contentType = "documentation";
        } else if (url.includes("tutorial") || url.includes("guide")) {
          contentType = url.includes("tutorial") ? "tutorial" : "guide";
        }
      }

      return {
        id: link.link_id,
        title: link.title || "Untitled Link",
        url: link.url,
        channel: link.published_to,
        author: link.sharer,
        contentType: contentType,
      };
    });

    // Transform pairwise closeness data to connections
    const links: LinkConnection[] = [];

    if (Array.isArray(pairwiseData)) {
      pairwiseData.forEach((item: any) => {
        // The backend returns objects with link_id_1, link_id_2, and similarity_score
        if (
          item.link_id_1 &&
          item.link_id_2 &&
          item.similarity_score &&
          item.similarity_score >= 0.1
        ) {
          links.push({
            source: item.link_id_1,
            target: item.link_id_2,
            closenessScore: item.similarity_score,
            reason: `${Math.round(
              item.similarity_score * 100
            )}% content similarity`,
          });
        }
      });
    }

    console.log("Analytics: Transformed data", {
      nodesCount: nodes.length,
      linksCount: links.length,
      nodesSample: nodes.slice(0, 2),
      linksSample: links.slice(0, 2),
    });

    return { nodes, links };
  }, [apiLinks, pairwiseData]);

  // Filter data based on search and score - ALWAYS call useMemo
  const filteredData = useMemo(() => {
    const filteredNodes = data.nodes.filter(
      (node) =>
        node.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        node.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
        node.channel.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredLinks = data.links.filter(
      (link) =>
        link.closenessScore >= minScore &&
        filteredNodes.some(
          (node) =>
            node.id ===
            (typeof link.source === "string" ? link.source : link.source.id)
        ) &&
        filteredNodes.some(
          (node) =>
            node.id ===
            (typeof link.target === "string" ? link.target : link.target.id)
        )
    );

    return { nodes: filteredNodes, links: filteredLinks };
  }, [data, searchTerm, minScore]);

  // Calculate analytics stats - ALWAYS call useMemo
  const analytics = useMemo(() => {
    const totalLinks = data.nodes.length;
    const totalConnections = data.links.length;
    const avgSimilarity =
      data.links.length > 0
        ? data.links.reduce((sum, link) => sum + link.closenessScore, 0) /
          data.links.length
        : 0;

    // Count by channel
    const channelCounts = data.nodes.reduce((acc, node) => {
      acc[node.channel] = (acc[node.channel] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Count by author
    const authorCounts = data.nodes.reduce((acc, node) => {
      acc[node.author] = (acc[node.author] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Top channels and authors
    const topChannels = Object.entries(channelCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);

    const topAuthors = Object.entries(authorCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);

    // Highly connected nodes (nodes with most connections)
    const nodeDegrees = data.nodes
      .map((node) => ({
        ...node,
        degree: data.links.filter(
          (link) =>
            (typeof link.source === "string" ? link.source : link.source.id) ===
              node.id ||
            (typeof link.target === "string" ? link.target : link.target.id) ===
              node.id
        ).length,
      }))
      .sort((a, b) => b.degree - a.degree)
      .slice(0, 5);

    return {
      totalLinks,
      totalConnections,
      avgSimilarity,
      topChannels,
      topAuthors,
      mostConnected: nodeDegrees,
    };
  }, [data]);

  // ALWAYS call useEffect - this is a hook
  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 800;
    const height = 600;
    const margin = { top: 20, right: 20, bottom: 20, left: 20 };

    svg.attr("width", width).attr("height", height);

    const container = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Reset all node positions before applying new layout
    filteredData.nodes.forEach((node) => {
      node.x = undefined;
      node.y = undefined;
      node.fx = undefined;
      node.fy = undefined;
    });

    // Create scales for link thickness and node size with better visibility
    const linkScale = d3
      .scaleLinear()
      .domain(
        d3.extent(
          filteredData.links,
          (d: LinkConnection) => d.closenessScore
        ) as [number, number]
      )
      .range([2, 12]); // Much thicker links for better visibility

    const nodeScale = d3
      .scaleLinear()
      .domain([
        1,
        d3.max(filteredData.nodes, (d: LinkNode) => {
          return filteredData.links.filter(
            (link) =>
              (typeof link.source === "string"
                ? link.source
                : link.source.id) === d.id ||
              (typeof link.target === "string"
                ? link.target
                : link.target.id) === d.id
          ).length;
        }) || 1,
      ])
      .range([12, 25]); // Larger nodes for better visibility

    // Color scale based on content type
    const colorScale = d3
      .scaleOrdinal<string>()
      .domain(["documentation", "article", "tutorial", "guide", "video"])
      .range(["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"]);

    // Create simulation based on layout type
    let simulation: d3.Simulation<LinkNode, LinkConnection>;

    if (layoutType === "force") {
      simulation = d3
        .forceSimulation<LinkNode>(filteredData.nodes)
        .force(
          "link",
          d3
            .forceLink<LinkNode, LinkConnection>(filteredData.links)
            .id((d: LinkNode) => d.id)
            .distance((d: LinkConnection) => {
              // Stronger connections pull nodes closer together
              return 80 - d.closenessScore * 60; // Range from 80 to 20
            })
            .strength((d: LinkConnection) => {
              // Stronger connections have more pull
              return d.closenessScore * 1.5;
            })
        )
        .force("charge", d3.forceManyBody().strength(-400)) // Stronger repulsion
        .force(
          "center",
          d3.forceCenter(
            (width - margin.left - margin.right) / 2,
            (height - margin.top - margin.bottom) / 2
          )
        )
        .force(
          "collision",
          d3.forceCollide().radius(
            (d: any) =>
              nodeScale(
                filteredData.links.filter(
                  (link) =>
                    (typeof link.source === "string"
                      ? link.source
                      : link.source.id) === d.id ||
                    (typeof link.target === "string"
                      ? link.target
                      : link.target.id) === d.id
                ).length
              ) + 8 // More spacing between nodes
          )
        );
    } else if (layoutType === "circular") {
      const angleStep = (2 * Math.PI) / filteredData.nodes.length;
      const radius =
        Math.min(
          width - margin.left - margin.right,
          height - margin.top - margin.bottom
        ) / 3;
      const centerX = (width - margin.left - margin.right) / 2;
      const centerY = (height - margin.top - margin.bottom) / 2;

      filteredData.nodes.forEach((node, i) => {
        node.fx = centerX + radius * Math.cos(i * angleStep);
        node.fy = centerY + radius * Math.sin(i * angleStep);
      });

      simulation = d3
        .forceSimulation<LinkNode>(filteredData.nodes)
        .force(
          "link",
          d3
            .forceLink<LinkNode, LinkConnection>(filteredData.links)
            .id((d: LinkNode) => d.id)
            .distance(50)
            .strength(0.1)
        )
        .alphaDecay(0.3)
        .alpha(0.3);
    } else {
      // hierarchical - arrange in levels based on connections
      const nodeConnections = new Map();
      filteredData.nodes.forEach((node) => {
        const connections = filteredData.links.filter(
          (link) =>
            (typeof link.source === "string" ? link.source : link.source.id) ===
              node.id ||
            (typeof link.target === "string" ? link.target : link.target.id) ===
              node.id
        ).length;
        nodeConnections.set(node.id, connections);
      });

      // Sort nodes by connection count (most connected at top)
      const sortedNodes = [...filteredData.nodes].sort(
        (a, b) =>
          (nodeConnections.get(b.id) || 0) - (nodeConnections.get(a.id) || 0)
      );

      const levels = 3;
      const nodesPerLevel = Math.ceil(sortedNodes.length / levels);

      sortedNodes.forEach((node, i) => {
        const level = Math.floor(i / nodesPerLevel);
        const positionInLevel = i % nodesPerLevel;
        const levelWidth = Math.min(
          nodesPerLevel,
          sortedNodes.length - level * nodesPerLevel
        );

        node.fx =
          ((width - margin.left - margin.right) * (positionInLevel + 1)) /
          (levelWidth + 1);
        node.fy =
          ((height - margin.top - margin.bottom) * (level + 1)) / (levels + 1);
      });

      simulation = d3
        .forceSimulation<LinkNode>(filteredData.nodes)
        .force(
          "link",
          d3
            .forceLink<LinkNode, LinkConnection>(filteredData.links)
            .id((d: LinkNode) => d.id)
            .distance(80)
            .strength(0.1)
        )
        .force("collision", d3.forceCollide().radius(30))
        .alphaDecay(0.3)
        .alpha(0.3);
    }

    // Create links with better visibility
    const link = container
      .append("g")
      .attr("class", "links")
      .selectAll("line")
      .data(filteredData.links)
      .join("line")
      .attr("stroke", (d: LinkConnection) => {
        // Color-code links by strength
        if (d.closenessScore > 0.7) return "#ef4444"; // Red for very high similarity
        if (d.closenessScore > 0.5) return "#f59e0b"; // Orange for high similarity
        if (d.closenessScore > 0.3) return "#10b981"; // Green for medium similarity
        return "#6b7280"; // Gray for low similarity
      })
      .attr("stroke-opacity", (d: LinkConnection) => {
        // Make stronger connections more opaque
        return Math.max(0.4, d.closenessScore);
      })
      .attr("stroke-width", (d: LinkConnection) => linkScale(d.closenessScore))
      .style("cursor", "pointer");

    // Create nodes
    const node = container
      .append("g")
      .attr("class", "nodes")
      .selectAll("circle")
      .data(filteredData.nodes)
      .join("circle")
      .attr("r", (d: LinkNode) =>
        nodeScale(
          filteredData.links.filter(
            (link) =>
              (typeof link.source === "string"
                ? link.source
                : link.source.id) === d.id ||
              (typeof link.target === "string"
                ? link.target
                : link.target.id) === d.id
          ).length
        )
      )
      .attr("fill", (d: LinkNode) => colorScale(d.contentType))
      .attr("stroke", "#fff")
      .attr("stroke-width", 2)
      .style("cursor", "pointer");

    // Create labels
    const label = container
      .append("g")
      .attr("class", "labels")
      .selectAll("text")
      .data(filteredData.nodes)
      .join("text")
      .text((d: LinkNode) =>
        d.title.length > 20 ? d.title.substring(0, 20) + "..." : d.title
      )
      .attr("font-size", "10px")
      .attr("font-family", "Arial, sans-serif")
      .attr("text-anchor", "middle")
      .attr("dy", "0.3em")
      .style("pointer-events", "none")
      .style("fill", "#333");

    // Add tooltips
    const tooltip = d3
      .select("body")
      .append("div")
      .attr("class", "tooltip")
      .style("position", "absolute")
      .style("visibility", "hidden")
      .style("background", "rgba(0, 0, 0, 0.8)")
      .style("color", "white")
      .style("padding", "8px")
      .style("border-radius", "4px")
      .style("font-size", "12px")
      .style("z-index", "1000");

    // Node interactions
    node
      .on("mouseover", function (event: any, d: LinkNode) {
        d3.select(this as SVGCircleElement).attr("stroke-width", 3);
        tooltip
          .style("visibility", "visible")
          .html(
            `<strong>${d.title}</strong><br/>
                 Author: ${d.author}<br/>
                 Channel: ${d.channel}<br/>
                 Type: ${d.contentType}`
          )
          .style("left", event.pageX + 10 + "px")
          .style("top", event.pageY - 10 + "px");
      })
      .on("mouseout", function () {
        d3.select(this as SVGCircleElement).attr("stroke-width", 2);
        tooltip.style("visibility", "hidden");
      })
      .on("click", function (_event: any, d: LinkNode) {
        setSelectedNode(d);
        // Highlight connected nodes and links
        const connectedLinks = filteredData.links.filter(
          (link) =>
            (typeof link.source === "string" ? link.source : link.source.id) ===
              d.id ||
            (typeof link.target === "string" ? link.target : link.target.id) ===
              d.id
        );

        link.attr("stroke-opacity", (l: LinkConnection) =>
          connectedLinks.includes(l) ? 1 : 0.1
        );
        node.attr("opacity", (n: LinkNode) => {
          if (n.id === d.id) return 1;
          return connectedLinks.some(
            (link) =>
              (typeof link.source === "string"
                ? link.source
                : link.source.id) === n.id ||
              (typeof link.target === "string"
                ? link.target
                : link.target.id) === n.id
          )
            ? 1
            : 0.3;
        });
      });

    // Link interactions with enhanced visibility
    link
      .on("mouseover", function (event: any, d: LinkConnection) {
        d3.select(this as SVGLineElement)
          .attr("stroke-width", linkScale(d.closenessScore) + 4)
          .attr("stroke-opacity", 1);
        tooltip
          .style("visibility", "visible")
          .html(
            `<strong>Connection</strong><br/>
                 Score: ${(d.closenessScore * 100).toFixed(1)}%<br/>
                 Reason: ${d.reason}`
          )
          .style("left", event.pageX + 10 + "px")
          .style("top", event.pageY - 10 + "px");
      })
      .on("mouseout", function (_event: any, d: LinkConnection) {
        d3.select(this as SVGLineElement)
          .attr("stroke-width", linkScale(d.closenessScore))
          .attr("stroke-opacity", Math.max(0.4, d.closenessScore));
        tooltip.style("visibility", "hidden");
      });

    // Drag behavior
    const drag = d3
      .drag()
      .on("start", function (event: any, d: any) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on("drag", function (event: any, d: any) {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on("end", function (event: any, d: any) {
        if (!event.active) simulation.alphaTarget(0);
        // Only allow free movement in force layout
        if (layoutType !== "force") {
          d.fx = d.x;
          d.fy = d.y;
        } else {
          d.fx = null;
          d.fy = null;
        }
      });

    node.call(drag as any);

    // Update positions on simulation tick
    simulation.on("tick", () => {
      link
        .attr(
          "x1",
          (d: LinkConnection) =>
            (typeof d.source === "string" ? 0 : d.source.x) || 0
        )
        .attr(
          "y1",
          (d: LinkConnection) =>
            (typeof d.source === "string" ? 0 : d.source.y) || 0
        )
        .attr(
          "x2",
          (d: LinkConnection) =>
            (typeof d.target === "string" ? 0 : d.target.x) || 0
        )
        .attr(
          "y2",
          (d: LinkConnection) =>
            (typeof d.target === "string" ? 0 : d.target.y) || 0
        );

      node
        .attr("cx", (d: LinkNode) => d.x || 0)
        .attr("cy", (d: LinkNode) => d.y || 0);

      label
        .attr("x", (d: LinkNode) => d.x || 0)
        .attr(
          "y",
          (d: LinkNode) =>
            (d.y || 0) +
            nodeScale(
              filteredData.links.filter(
                (link) =>
                  (typeof link.source === "string"
                    ? link.source
                    : link.source.id) === d.id ||
                  (typeof link.target === "string"
                    ? link.target
                    : link.target.id) === d.id
              ).length
            ) +
            15
        );
    });

    // Cleanup tooltip on component unmount
    return () => {
      tooltip.remove();
    };
  }, [filteredData, layoutType]);

  const resetView = () => {
    setSelectedNode(null);
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("line").attr("stroke-opacity", 0.6);
    svg.selectAll("circle").attr("opacity", 1);
  };

  // Use resetView to avoid unused variable warning
  React.useEffect(() => {
    // Reset view when layout type changes
    resetView();
  }, [layoutType]);

  // NOW handle all conditional rendering AFTER all hooks are called
  // Immediate fallback to prevent blank page
  if (linksLoading === undefined && pairwiseLoading === undefined) {
    console.log("Analytics: Hooks not initialized yet");
    return (
      <div className="p-6 bg-white rounded-lg shadow-lg">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-600">Initializing analytics...</div>
        </div>
      </div>
    );
  }

  // Loading state
  if (linksLoading || pairwiseLoading) {
    console.log("Analytics: Loading state");
    return (
      <div className="p-6 bg-white rounded-lg shadow-lg">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
          <div className="text-gray-600">Loading analytics data...</div>
        </div>
      </div>
    );
  }

  // Error state
  if (linksError || pairwiseError) {
    console.log("Analytics: Error state", { linksError, pairwiseError });
    return (
      <div className="p-6 bg-white rounded-lg shadow-lg">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-red-500 text-4xl mb-4">⚠️</div>
            <div className="text-red-600 font-medium mb-2">
              Error loading analytics
            </div>
            <div className="text-red-500 text-sm">
              {(linksError as any)?.message ||
                (pairwiseError as any)?.message ||
                "Unknown error"}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">
          Link Relationship Analytics
        </h2>

        {/* Show message if no data */}
        {(!data.nodes.length || !data.links.length) && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <h3 className="text-lg font-medium text-yellow-800 mb-2">
              No Data Available
            </h3>
            <p className="text-yellow-700">
              {!data.nodes.length
                ? "No links found. Please add some links first."
                : "No similarity connections found. The system may still be processing relationships between your links."}
            </p>
            <div className="mt-2 text-sm text-yellow-600">
              <p>Debug info:</p>
              <ul className="list-disc ml-4">
                <li>Total links: {data.nodes.length}</li>
                <li>Total connections: {data.links.length}</li>
                <li>Filtered links: {filteredData.nodes.length}</li>
                <li>Filtered connections: {filteredData.links.length}</li>
              </ul>
            </div>
          </div>
        )}

        {/* Only show analytics if we have data */}
        {data.nodes.length > 0 && <></>}

        {/* Always show controls */}
        <div className="flex flex-wrap gap-4 mb-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search Links
            </label>
            <input
              type="text"
              placeholder="Search by title, author, or channel..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 placeholder-gray-500"
            />
          </div>

          <div className="min-w-[150px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Layout
            </label>
            <select
              value={layoutType}
              onChange={(e) =>
                setLayoutType(
                  e.target.value as "force" | "circular" | "hierarchical"
                )
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
            >
              <option value="force">Force-Directed</option>
              <option value="circular">Circular</option>
              <option value="hierarchical">Hierarchical</option>
            </select>
          </div>

          <div className="min-w-[180px]">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Min Closeness Score
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={minScore}
              onChange={(e) => setMinScore(parseFloat(e.target.value))}
              className="w-full"
            />
            <span className="text-sm text-gray-600">
              {(minScore * 100).toFixed(0)}%
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              Content Types
            </h4>
            <div className="flex flex-wrap gap-4">
              {["documentation", "article", "tutorial", "guide", "video"].map(
                (type) => (
                  <div key={type} className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{
                        backgroundColor: d3
                          .scaleOrdinal<string>()
                          .domain([
                            "documentation",
                            "article",
                            "tutorial",
                            "guide",
                            "video",
                          ])
                          .range([
                            "#3b82f6",
                            "#10b981",
                            "#f59e0b",
                            "#ef4444",
                            "#8b5cf6",
                          ])(type),
                      }}
                    />
                    <span className="text-sm text-gray-600 capitalize">
                      {type}
                    </span>
                  </div>
                )
              )}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">
              Connection Strength
            </h4>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-1 bg-red-500"></div>
                <span className="text-sm text-gray-600">Very High (70%+)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-1 bg-orange-500"></div>
                <span className="text-sm text-gray-600">High (50-70%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-1 bg-green-500"></div>
                <span className="text-sm text-gray-600">Medium (30-50%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-1 bg-gray-400"></div>
                <span className="text-sm text-gray-600">Low (&lt;30%)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Graph */}
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <svg
          ref={svgRef}
          className="w-full"
          style={{ background: "#fafafa" }}
        />
      </div>

      {/* Selected Node Info */}
      {selectedNode && (
        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <h4 className="font-medium text-blue-900 mb-2">
            Selected Link Details
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <strong className="text-blue-800">Title:</strong>{" "}
              <span className="text-black">{selectedNode.title}</span>
            </div>
            <div>
              <strong className="text-blue-800">Author:</strong>{" "}
              <span className="text-black">{selectedNode.author}</span>
            </div>
            <div>
              <strong className="text-blue-800">Channel:</strong>{" "}
              <span className="text-black">{selectedNode.channel}</span>
            </div>
            <div>
              <strong className="text-blue-800">Type:</strong>{" "}
              <span className="text-black">{selectedNode.contentType}</span>
            </div>
            <div className="md:col-span-2">
              <strong className="text-blue-800">URL:</strong>
              <a
                href={selectedNode.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline ml-1"
              >
                <span className="text-black">{selectedNode.url}</span>
              </a>
            </div>
          </div>

          {/* Connected Links */}
          <div className="mt-3">
            <strong className="text-blue-800">Connected Links:</strong>
            <div className="mt-2 space-y-1">
              {filteredData.links
                .filter(
                  (link) =>
                    (typeof link.source === "string"
                      ? link.source
                      : link.source.id) === selectedNode.id ||
                    (typeof link.target === "string"
                      ? link.target
                      : link.target.id) === selectedNode.id
                )
                .map((link, index) => {
                  const connectedNodeId =
                    (typeof link.source === "string"
                      ? link.source
                      : link.source.id) === selectedNode.id
                      ? typeof link.target === "string"
                        ? link.target
                        : link.target.id
                      : typeof link.source === "string"
                      ? link.source
                      : link.source.id;
                  const connectedNode = filteredData.nodes.find(
                    (n) => n.id === connectedNodeId
                  );
                  return (
                    <div
                      key={index}
                      className="text-xs bg-white p-2 rounded border"
                    >
                      <span className="font-medium">
                        <span className="text-black">{connectedNode?.title}</span>
                      </span>
                      <span className="text-gray-600 ml-2">
                        ({(link.closenessScore * 100).toFixed(1)}% similar)
                      </span>
                      <div className="text-gray-500 mt-1">{link.reason}</div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
        <div className="bg-gray-50 p-3 rounded">
          <div className="text-2xl font-bold text-gray-800">
            {filteredData.nodes.length}
          </div>
          <div className="text-sm text-gray-600">Links Shown</div>
        </div>
        <div className="bg-gray-50 p-3 rounded">
          <div className="text-2xl font-bold text-gray-800">
            {filteredData.links.length}
          </div>
          <div className="text-sm text-gray-600">Connections</div>
        </div>
        <div className="bg-gray-50 p-3 rounded">
          <div className="text-2xl font-bold text-gray-800">
            {filteredData.links.length > 0
              ? (
                  (filteredData.links.reduce(
                    (sum, link) => sum + link.closenessScore,
                    0
                  ) /
                    filteredData.links.length) *
                  100
                ).toFixed(1)
              : 0}
            %
          </div>
          <div className="text-sm text-gray-600">Avg Similarity</div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
