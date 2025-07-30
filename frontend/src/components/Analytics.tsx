import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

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
const mockGraphData: GraphData = {
  nodes: [
    {
      id: "1",
      title: "Understanding React Hooks",
      url: "https://example.com/react-hooks",
      channel: "React Official",
      author: "React Team",
      contentType: "documentation",
    },
    {
      id: "2",
      title: "Advanced useState Patterns",
      url: "https://example.com/usestate-patterns",
      channel: "Dev Blog",
      author: "John Doe",
      contentType: "article",
    },
    {
      id: "3",
      title: "Custom Hooks Best Practices",
      url: "https://example.com/custom-hooks",
      channel: "Medium",
      author: "Jane Smith",
      contentType: "tutorial",
    },
    {
      id: "4",
      title: "React Performance Optimization",
      url: "https://example.com/react-performance",
      channel: "Tech Blog",
      author: "Alex Johnson",
      contentType: "guide",
    },
    {
      id: "5",
      title: "State Management in React",
      url: "https://example.com/state-management",
      channel: "Dev Community",
      author: "Sarah Wilson",
      contentType: "article",
    },
    {
      id: "6",
      title: "React Testing Library Guide",
      url: "https://example.com/testing-library",
      channel: "Testing Hub",
      author: "Mike Chen",
      contentType: "tutorial",
    },
  ],
  links: [
    {
      source: "1",
      target: "2",
      closenessScore: 0.85,
      reason: "Both discuss React Hooks patterns",
    },
    {
      source: "1",
      target: "3",
      closenessScore: 0.75,
      reason: "Custom hooks build on basic hooks",
    },
    {
      source: "2",
      target: "5",
      closenessScore: 0.7,
      reason: "useState is part of state management",
    },
    {
      source: "3",
      target: "4",
      closenessScore: 0.6,
      reason: "Custom hooks can improve performance",
    },
    {
      source: "4",
      target: "5",
      closenessScore: 0.8,
      reason: "Performance and state management are related",
    },
    {
      source: "1",
      target: "4",
      closenessScore: 0.55,
      reason: "Hooks can impact performance",
    },
    {
      source: "2",
      target: "6",
      closenessScore: 0.65,
      reason: "Testing useState patterns",
    },
    {
      source: "3",
      target: "6",
      closenessScore: 0.7,
      reason: "Testing custom hooks",
    },
  ],
};

const Analytics: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [data] = useState<GraphData>(mockGraphData);
  const [selectedNode, setSelectedNode] = useState<LinkNode | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [minScore, setMinScore] = useState(0.5);
  const [layoutType, setLayoutType] = useState<
    "force" | "circular" | "hierarchical"
  >("force");

  // Filter data based on search and score
  const filteredData = React.useMemo(() => {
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

    // Create scales for link thickness and node size
    const linkScale = d3
      .scaleLinear()
      .domain(
        d3.extent(
          filteredData.links,
          (d: LinkConnection) => d.closenessScore
        ) as [number, number]
      )
      .range([1, 5]);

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
      .range([8, 20]);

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
            .distance((d: LinkConnection) => 100 - d.closenessScore * 50)
            .strength((d: LinkConnection) => d.closenessScore)
        )
        .force("charge", d3.forceManyBody().strength(-300))
        .force(
          "center",
          d3.forceCenter(
            (width - margin.left - margin.right) / 2,
            (height - margin.top - margin.bottom) / 2
          )
        )
        .force(
          "collision",
          d3
            .forceCollide()
            .radius(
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
                ) + 5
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

    // Create links
    const link = container
      .append("g")
      .attr("class", "links")
      .selectAll("line")
      .data(filteredData.links)
      .join("line")
      .attr("stroke", "#999")
      .attr("stroke-opacity", 0.6)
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

    // Link interactions
    link
      .on("mouseover", function (event: any, d: LinkConnection) {
        d3.select(this as SVGLineElement).attr(
          "stroke-width",
          linkScale(d.closenessScore) + 2
        );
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
        d3.select(this as SVGLineElement).attr(
          "stroke-width",
          linkScale(d.closenessScore)
        );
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

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">
          Link Relationship Analytics
        </h2>

        {/* Controls */}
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
        <div className="mb-4">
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
              {selectedNode.title}
            </div>
            <div>
              <strong className="text-blue-800">Author:</strong>{" "}
              {selectedNode.author}
            </div>
            <div>
              <strong className="text-blue-800">Channel:</strong>{" "}
              {selectedNode.channel}
            </div>
            <div>
              <strong className="text-blue-800">Type:</strong>{" "}
              {selectedNode.contentType}
            </div>
            <div className="md:col-span-2">
              <strong className="text-blue-800">URL:</strong>
              <a
                href={selectedNode.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline ml-1"
              >
                {selectedNode.url}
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
                        {connectedNode?.title}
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
