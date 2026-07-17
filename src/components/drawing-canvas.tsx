"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { 
  Square, 
  Circle, 
  PenTool, 
  MousePointer, 
  Type, 
  ArrowRight, 
  StickyNote, 
  Undo2, 
  Redo2, 
  ZoomIn, 
  ZoomOut, 
  Maximize, 
  Trash2, 
  Save, 
  Palette,
  Layers
} from "lucide-react";

export interface DrawElement {
  id: string;
  type: "freehand" | "rect" | "circle" | "diamond" | "arrow" | "text" | "sticky";
  x: number;
  y: number;
  width: number;
  height: number;
  points?: { x: number; y: number }[]; // For freehand sketching
  text?: string;
  color: string;
  fill: string;
}

interface DrawingCanvasProps {
  initialElements: DrawElement[];
  onSave: (elements: DrawElement[]) => void;
  onClose: () => void;
}

const COLORS = [
  { stroke: "#1e1b2e", fill: "transparent", name: "Ink" },
  { stroke: "#6f5df6", fill: "#f0edff", name: "Accent" },
  { stroke: "#34a878", fill: "#e4f7ef", name: "Green" },
  { stroke: "#e8893d", fill: "#fff1e4", name: "Orange" },
  { stroke: "#ea4335", fill: "#fce8e6", name: "Red" },
  { stroke: "#4285f4", fill: "#e8f0fe", name: "Blue" },
];

export function DrawingCanvas({ initialElements, onSave, onClose }: DrawingCanvasProps) {
  const [elements, setElements] = useState<DrawElement[]>(initialElements);
  const [history, setHistory] = useState<DrawElement[][]>([initialElements]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [tool, setTool] = useState<DrawElement["type"] | "select">("select");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Styling settings
  const [selectedColor, setSelectedColor] = useState("#6f5df6");
  const [selectedFill, setSelectedFill] = useState("#f0edff");

  // Canvas Pan & Zoom
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);

  // Drawing state
  const [drawingElement, setDrawingElement] = useState<DrawElement | null>(null);
  const [resizeHandle, setResizeHandle] = useState<string | null>(null); // "nw", "ne", "se", "sw" etc

  const svgRef = useRef<SVGSVGElement | null>(null);
  const startDragRef = useRef({ x: 0, y: 0 });
  const startPanRef = useRef({ x: 0, y: 0 });
  const selectedStartBounds = useRef({ x: 0, y: 0, w: 0, h: 0 });
  const elementIdCounter = useRef(initialElements.length);

  // Add action to history helper
  const updateElementsAndHistory = useCallback((newElements: DrawElement[]) => {
    setElements(newElements);
    const nextHistory = history.slice(0, historyIndex + 1);
    setHistory([...nextHistory, newElements]);
    setHistoryIndex(nextHistory.length);
  }, [history, historyIndex]);

  // Undo & Redo
  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setElements(history[historyIndex - 1]);
    }
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setElements(history[historyIndex + 1]);
    }
  }, [history, historyIndex]);

  // Keyboard listeners (Delete, Escape, Ctrl+Z, Ctrl+Y)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) {
        return; // Don't trigger shortcuts when typing text
      }
      
      const isMac = navigator.userAgent.includes("Mac");
      const ctrlKey = isMac ? e.metaKey : e.ctrlKey;

      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedId) {
          updateElementsAndHistory(elements.filter((el) => el.id !== selectedId));
          setSelectedId(null);
        }
      } else if (e.key === "Escape") {
        setSelectedId(null);
        setTool("select");
      } else if (ctrlKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      } else if (ctrlKey && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [elements, selectedId, handleUndo, handleRedo, updateElementsAndHistory]);

  // Convert client cursor coords to SVG user space (applying pan and zoom)
  const getSvgCoordinates = (clientX: number, clientY: number) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const x = (clientX - rect.left - pan.x) / zoom;
    const y = (clientY - rect.top - pan.y) / zoom;
    return { x, y };
  };

  // Mouse / Touch handlers
  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 1 || e.shiftKey) {
      // Middle click or shift drag = pan
      setIsPanning(true);
      startPanRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
      return;
    }

    const { x, y } = getSvgCoordinates(e.clientX, e.clientY);
    startDragRef.current = { x, y };

    if (tool === "select") {
      // Check if clicking resize handles
      if (selectedId) {
        const selected = elements.find((el) => el.id === selectedId);
        if (selected && selected.type !== "freehand") {
          const handles = getResizeHandles(selected);
          const clickedHandle = Object.entries(handles).find(([, h]) => {
            const distance = Math.hypot(x - h.x, y - h.y);
            return distance <= 8; // Handle size radius
          });
          if (clickedHandle) {
            setResizeHandle(clickedHandle[0]);
            selectedStartBounds.current = {
              x: selected.x,
              y: selected.y,
              w: selected.width,
              h: selected.height,
            };
            return;
          }
        }
      }

      // Check if clicking an element
      const clicked = [...elements].reverse().find((el) => {
        if (el.type === "freehand") {
          // simple check for freehand path bounds
          return (
            x >= el.x &&
            x <= el.x + el.width &&
            y >= el.y &&
            y <= el.y + el.height
          );
        }
        return (
          x >= el.x &&
          x <= el.x + el.width &&
          y >= el.y &&
          y <= el.y + el.height
        );
      });

      if (clicked) {
        setSelectedId(clicked.id);
        const selected = clicked;
        selectedStartBounds.current = {
          x: selected.x,
          y: selected.y,
          w: selected.width,
          h: selected.height,
        };
        // Set style pickers to match the clicked element
        setSelectedColor(clicked.color);
        setSelectedFill(clicked.fill);
      } else {
        setSelectedId(null);
      }
    } else {
      // Create new element outline
      const newId = `el-${elementIdCounter.current++}`;
      const newEl: DrawElement = {
        id: newId,
        type: tool,
        x,
        y,
        width: 0,
        height: 0,
        color: selectedColor,
        fill: tool === "sticky" ? selectedFill : (tool === "rect" || tool === "circle" || tool === "diamond" ? "transparent" : selectedFill),
        text: tool === "sticky" ? "Sticky Note" : tool === "text" ? "Type text..." : "",
        points: tool === "freehand" ? [{ x: 0, y: 0 }] : undefined,
      };

      if (tool === "freehand") {
        newEl.points = [{ x: 0, y: 0 }];
      }

      setDrawingElement(newEl);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isPanning) {
      setPan({
        x: e.clientX - startPanRef.current.x,
        y: e.clientY - startPanRef.current.y,
      });
      return;
    }

    const { x, y } = getSvgCoordinates(e.clientX, e.clientY);

    // Resizing selected element
    if (selectedId && resizeHandle) {
      const bounds = selectedStartBounds.current;
      const dx = x - startDragRef.current.x;
      const dy = y - startDragRef.current.y;
      
      setElements((prev) =>
        prev.map((el) => {
          if (el.id !== selectedId) return el;
          let nx = el.x, ny = el.y, nw = el.width, nh = el.height;

          if (resizeHandle.includes("e")) nw = Math.max(10, bounds.w + dx);
          if (resizeHandle.includes("s")) nh = Math.max(10, bounds.h + dy);
          if (resizeHandle.includes("w")) {
            const proposedW = bounds.w - dx;
            if (proposedW >= 10) {
              nx = bounds.x + dx;
              nw = proposedW;
            }
          }
          if (resizeHandle.includes("n")) {
            const proposedH = bounds.h - dy;
            if (proposedH >= 10) {
              ny = bounds.y + dy;
              nh = proposedH;
            }
          }

          return { ...el, x: nx, y: ny, width: nw, height: nh };
        })
      );
      return;
    }

    // Dragging/moving selected element
    if (selectedId && startDragRef.current && e.buttons === 1) {
      const dx = x - startDragRef.current.x;
      const dy = y - startDragRef.current.y;
      setElements((prev) =>
        prev.map((el) => {
          if (el.id !== selectedId) return el;
          if (el.type === "freehand") {
            return {
              ...el,
              x: selectedStartBounds.current.x + dx,
              y: selectedStartBounds.current.y + dy,
            };
          }
          return {
            ...el,
            x: selectedStartBounds.current.x + dx,
            y: selectedStartBounds.current.y + dy,
          };
        })
      );
      return;
    }

    // Creating new element
    if (drawingElement) {
      const dx = x - startDragRef.current.x;
      const dy = y - startDragRef.current.y;

      if (drawingElement.type === "freehand" && drawingElement.points) {
        const nextPoints = [...drawingElement.points, { x: x - drawingElement.x, y: y - drawingElement.y }];
        setDrawingElement({ ...drawingElement, points: nextPoints });
      } else {
        const newX = dx < 0 ? x : drawingElement.x;
        const newY = dy < 0 ? y : drawingElement.y;
        const newW = Math.abs(dx);
        const newH = Math.abs(dy);

        setDrawingElement({
          ...drawingElement,
          x: newX,
          y: newY,
          width: newW,
          height: newH,
        });
      }
    }
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    setResizeHandle(null);

    if (drawingElement) {
      // Normalize drawing element coordinates and scale
      let finalEl = { ...drawingElement };
      if (finalEl.type === "freehand" && finalEl.points) {
        // Find bounding box for freehand lines
        const xs = finalEl.points.map((p) => p.x);
        const ys = finalEl.points.map((p) => p.y);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);

        const adjustedX = finalEl.x + minX;
        const adjustedY = finalEl.y + minY;
        const adjustedW = maxX - minX;
        const adjustedH = maxY - minY;

        // Shift points to be relative to final box origin
        const adjustedPoints = finalEl.points.map((p) => ({
          x: p.x - minX,
          y: p.y - minY,
        }));

        finalEl = {
          ...finalEl,
          x: adjustedX,
          y: adjustedY,
          width: adjustedW,
          height: adjustedH,
          points: adjustedPoints,
        };
      }

      // Check if item has any dimensions
      if (finalEl.type === "freehand" || finalEl.width > 5 || finalEl.height > 5 || finalEl.type === "text" || finalEl.type === "sticky") {
        if (finalEl.type === "text" || finalEl.type === "sticky") {
          finalEl.width = Math.max(finalEl.width, 140);
          finalEl.height = Math.max(finalEl.height, 70);
        }
        updateElementsAndHistory([...elements, finalEl]);
        setSelectedId(finalEl.id);
      }
      setDrawingElement(null);
      setTool("select"); // switch back to selection pointer
    } else if (selectedId) {
      // Save history after finishing a drag/resize
      updateElementsAndHistory(elements);
    }
  };

  // Resize handle calculation helper
  const getResizeHandles = (el: DrawElement) => {
    const x = el.x;
    const y = el.y;
    const w = el.width;
    const h = el.height;
    return {
      nw: { x, y },
      ne: { x: x + w, y },
      se: { x: x + w, y: y + h },
      sw: { x, y: y + h },
    };
  };

  // Update text values
  const handleTextChange = (id: string, text: string) => {
    const next = elements.map((el) => {
      if (el.id === id) return { ...el, text };
      return el;
    });
    setElements(next);
  };

  const handleTextBlur = () => {
    updateElementsAndHistory(elements);
  };

  // Delete selected item
  const handleDeleteSelected = () => {
    if (selectedId) {
      updateElementsAndHistory(elements.filter((el) => el.id !== selectedId));
      setSelectedId(null);
    }
  };

  // Background grid calculations
  const getGridPattern = () => {
    const size = 30;
    // Simple light dots background
    return (
      <pattern id="grid" width={size} height={size} patternUnits="userSpaceOnUse">
        <circle cx={size / 2} cy={size / 2} r="1" fill="var(--border)" opacity="0.6" />
      </pattern>
    );
  };

  return (
    <div 
      className="drawing-canvas-overlay"
      style={{
        position: "fixed",
        inset: 0,
        background: "var(--bg)",
        zIndex: 100,
        display: "flex",
        flexDirection: "column",
        userSelect: "none",
        fontFamily: "sans-serif"
      }}
    >
      {/* Top action header toolbar */}
      <header 
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 24px",
          borderBottom: "1px solid var(--border)",
          background: "var(--surface)",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span style={{ fontWeight: 700, fontSize: "15px", color: "var(--ink)", display: "flex", alignItems: "center", gap: "8px" }}>
            <Layers size={18} style={{ color: "var(--accent)" }} /> Canvas Drawing Board
          </span>
          <div style={{ width: "1px", height: "20px", background: "var(--border)" }} />
          {/* Zoom controls */}
          <div style={{ display: "flex", alignItems: "center", gap: "2px", background: "var(--bg)", borderRadius: "8px", padding: "2px" }}>
            <button 
              className="icon-button" 
              onClick={() => setZoom(Math.max(0.2, zoom - 0.1))} 
              style={{ width: "28px", height: "28px", display: "grid", placeItems: "center", border: 0, borderRadius: "6px" }}
              title="Zoom Out"
            >
              <ZoomOut size={14} />
            </button>
            <span style={{ fontSize: "11px", fontWeight: "bold", width: "42px", textAlign: "center", color: "var(--muted)" }}>
              {Math.round(zoom * 100)}%
            </span>
            <button 
              className="icon-button" 
              onClick={() => setZoom(Math.min(3, zoom + 0.1))} 
              style={{ width: "28px", height: "28px", display: "grid", placeItems: "center", border: 0, borderRadius: "6px" }}
              title="Zoom In"
            >
              <ZoomIn size={14} />
            </button>
            <button 
              className="icon-button" 
              onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} 
              style={{ width: "28px", height: "28px", display: "grid", placeItems: "center", border: 0, borderRadius: "6px" }}
              title="Reset View"
            >
              <Maximize size={12} />
            </button>
          </div>
        </div>

        {/* Drawing Tools toolbar */}
        <div 
          style={{ 
            display: "flex", 
            alignItems: "center", 
            gap: "4px", 
            background: "var(--surface)", 
            border: "1px solid var(--border)", 
            padding: "4px", 
            borderRadius: "10px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.03)"
          }}
        >
          {[
            { id: "select", icon: MousePointer, label: "Select (V)" },
            { id: "freehand", icon: PenTool, label: "Draw (P)" },
            { id: "rect", icon: Square, label: "Box (R)" },
            { id: "circle", icon: Circle, label: "Circle (O)" },
            { id: "diamond", icon: Square, label: "Diamond (D)", rotate: 45 },
            { id: "arrow", icon: ArrowRight, label: "Arrow (A)" },
            { id: "text", icon: Type, label: "Text (T)" },
            { id: "sticky", icon: StickyNote, label: "Sticky Note (S)" },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = tool === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setTool(item.id as DrawElement["type"] | "select"); setSelectedId(null); }}
                style={{
                  width: "36px",
                  height: "36px",
                  border: 0,
                  borderRadius: "8px",
                  background: isActive ? "var(--accent)" : "transparent",
                  color: isActive ? "white" : "var(--muted)",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  transform: item.rotate ? `rotate(${item.rotate}deg)` : undefined
                }}
                title={item.label}
              >
                <Icon size={16} />
              </button>
            );
          })}
        </div>

        {/* Save & Exit Buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {/* Undo / Redo */}
          <button 
            className="icon-button" 
            disabled={historyIndex === 0} 
            onClick={handleUndo} 
            style={{ width: "32px", height: "32px", opacity: historyIndex === 0 ? 0.4 : 1, display: "grid", placeItems: "center", border: "1px solid var(--border)", borderRadius: "8px" }}
            title="Undo"
          >
            <Undo2 size={14} />
          </button>
          <button 
            className="icon-button" 
            disabled={historyIndex >= history.length - 1} 
            onClick={handleRedo} 
            style={{ width: "32px", height: "32px", opacity: historyIndex >= history.length - 1 ? 0.4 : 1, display: "grid", placeItems: "center", border: "1px solid var(--border)", borderRadius: "8px" }}
            title="Redo"
          >
            <Redo2 size={14} />
          </button>

          {selectedId && (
            <button 
              className="icon-button" 
              onClick={handleDeleteSelected} 
              style={{ width: "32px", height: "32px", color: "#ff5e5e", border: "1px solid var(--border)", borderRadius: "8px", display: "grid", placeItems: "center" }}
              title="Delete Selected"
            >
              <Trash2 size={14} />
            </button>
          )}

          <div style={{ width: "1px", height: "20px", background: "var(--border)", margin: "0 4px" }} />

          <button
            onClick={onClose}
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              border: "1px solid var(--border)",
              background: "var(--bg)",
              color: "var(--ink)",
              fontWeight: 600,
              fontSize: "13px"
            }}
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(elements)}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: 0,
              background: "var(--accent)",
              color: "white",
              fontWeight: 600,
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              gap: "6px"
            }}
          >
            <Save size={14} /> Save Board
          </button>
        </div>
      </header>

      {/* Main workspace layout */}
      <div style={{ flex: 1, display: "flex", position: "relative", overflow: "hidden" }}>
        
        {/* Left Side: Element styling properties */}
        <aside 
          style={{
            width: "220px",
            borderRight: "1px solid var(--border)",
            background: "var(--surface)",
            padding: "20px",
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            zIndex: 10
          }}
        >
          {/* Color Palettes */}
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <span style={{ fontSize: "11px", fontWeight: "bold", color: "var(--muted)", letterSpacing: "0.5px", display: "flex", alignItems: "center", gap: "4px" }}>
              <Palette size={12} /> STROKE COLOR
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
              {COLORS.map((c) => (
                <button
                  key={c.stroke}
                  onClick={() => {
                    setSelectedColor(c.stroke);
                    if (selectedId) {
                      setElements(elements.map((el) => (el.id === selectedId ? { ...el, color: c.stroke } : el)));
                    }
                  }}
                  style={{
                    height: "30px",
                    background: c.stroke === "transparent" ? "white" : c.stroke,
                    border: selectedColor === c.stroke ? "2px solid var(--accent)" : "1px solid var(--border)",
                    borderRadius: "6px",
                    cursor: "pointer"
                  }}
                  title={c.name}
                />
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <span style={{ fontSize: "11px", fontWeight: "bold", color: "var(--muted)", letterSpacing: "0.5px", display: "flex", alignItems: "center", gap: "4px" }}>
              <Palette size={12} /> FILL / STICKY BG
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
              {COLORS.map((c) => (
                <button
                  key={c.fill}
                  onClick={() => {
                    setSelectedFill(c.fill);
                    if (selectedId) {
                      setElements(elements.map((el) => (el.id === selectedId ? { ...el, fill: c.fill } : el)));
                    }
                  }}
                  style={{
                    height: "30px",
                    background: c.fill,
                    border: selectedFill === c.fill ? "2px solid var(--accent)" : "1px solid var(--border)",
                    borderRadius: "6px",
                    cursor: "pointer",
                    backgroundImage: c.fill === "transparent" ? "linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)" : undefined,
                    backgroundSize: c.fill === "transparent" ? "10px 10px" : undefined,
                    backgroundPosition: c.fill === "transparent" ? "0 0, 0 5px, 5px -5px, -5px 0" : undefined
                  }}
                  title={c.name}
                />
              ))}
            </div>
          </div>

          {/* Quick tips */}
          <div style={{ marginTop: "auto", borderTop: "1px solid var(--border)", paddingTop: "15px", fontSize: "11px", color: "var(--muted)", lineHeight: "1.5" }}>
            <p style={{ margin: "0 0 8px", fontWeight: "bold" }}>Keyboard Shortcuts:</p>
            <ul style={{ paddingLeft: "15px", margin: 0, display: "grid", gap: "4px" }}>
              <li><strong>Backspace</strong>: Delete item</li>
              <li><strong>Ctrl + Z</strong>: Undo</li>
              <li><strong>Ctrl + Y</strong>: Redo</li>
              <li><strong>Shift + Drag</strong>: Pan Canvas</li>
            </ul>
          </div>
        </aside>

        {/* Center: Canvas SVG renderer */}
        <main style={{ flex: 1, position: "relative", cursor: tool === "select" ? "default" : "crosshair" }}>
          <svg
            ref={svgRef}
            width="100%"
            height="100%"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            style={{ display: "block", background: "var(--bg)" }}
          >
            {/* Background Grid Pattern */}
            <defs>{getGridPattern()}</defs>
            <rect width="100%" height="100%" fill="url(#grid)" />

            {/* Transform Group (Panning & Zooming) */}
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Elements rendering */}
              {elements.map((el) => {
                
                // Freehand Sketch
                if (el.type === "freehand" && el.points) {
                  const d = el.points.reduce((path, p, idx) => {
                    return path + `${idx === 0 ? "M" : "L"} ${el.x + p.x} ${el.y + p.y}`;
                  }, "");
                  return (
                    <path
                      key={el.id}
                      d={d}
                      fill="none"
                      stroke={el.color}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                }

                // Box Rectangle
                if (el.type === "rect") {
                  return (
                    <rect
                      key={el.id}
                      x={el.x}
                      y={el.y}
                      width={el.width}
                      height={el.height}
                      fill={el.fill}
                      stroke={el.color}
                      strokeWidth="2"
                      rx="4"
                    />
                  );
                }

                // Oval Circle
                if (el.type === "circle") {
                  return (
                    <ellipse
                      key={el.id}
                      cx={el.x + el.width / 2}
                      cy={el.y + el.height / 2}
                      rx={el.width / 2}
                      ry={el.height / 2}
                      fill={el.fill}
                      stroke={el.color}
                      strokeWidth="2"
                    />
                  );
                }

                // Diamond
                if (el.type === "diamond") {
                  const points = `
                    ${el.x + el.width / 2},${el.y}
                    ${el.x + el.width},${el.y + el.height / 2}
                    ${el.x + el.width / 2},${el.y + el.height}
                    ${el.x},${el.y + el.height / 2}
                  `;
                  return (
                    <polygon
                      key={el.id}
                      points={points}
                      fill={el.fill}
                      stroke={el.color}
                      strokeWidth="2"
                    />
                  );
                }

                // Directional Arrow
                if (el.type === "arrow") {
                  const x1 = el.x;
                  const y1 = el.y;
                  const x2 = el.x + el.width;
                  const y2 = el.y + el.height;
                  
                  // Arrow Head calculation
                  const angle = Math.atan2(y2 - y1, x2 - x1);
                  const headLength = 12;
                  const arrowHeadX1 = x2 - headLength * Math.cos(angle - Math.PI / 6);
                  const arrowHeadY1 = y2 - headLength * Math.sin(angle - Math.PI / 6);
                  const arrowHeadX2 = x2 - headLength * Math.cos(angle + Math.PI / 6);
                  const arrowHeadY2 = y2 - headLength * Math.sin(angle + Math.PI / 6);

                  return (
                    <g key={el.id}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={el.color}
                        strokeWidth="2"
                      />
                      <polygon
                        points={`${x2},${y2} ${arrowHeadX1},${arrowHeadY1} ${arrowHeadX2},${arrowHeadY2}`}
                        fill={el.color}
                      />
                    </g>
                  );
                }

                // Text Field or Sticky Note
                if (el.type === "text" || el.type === "sticky") {
                  const isSticky = el.type === "sticky";
                  return (
                    <foreignObject
                      key={el.id}
                      x={el.x}
                      y={el.y}
                      width={el.width}
                      height={el.height}
                    >
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          background: isSticky ? el.fill : "transparent",
                          border: isSticky ? `1px solid ${el.color}` : "1px dashed transparent",
                          boxShadow: isSticky ? "0 4px 10px rgba(0,0,0,0.06)" : undefined,
                          padding: isSticky ? "12px" : "4px",
                          borderRadius: isSticky ? "8px" : 0,
                          display: "flex",
                          flexDirection: "column",
                          boxSizing: "border-box",
                          overflow: "hidden"
                        }}
                      >
                        <textarea
                          value={el.text || ""}
                          onChange={(e) => handleTextChange(el.id, e.target.value)}
                          onBlur={handleTextBlur}
                          placeholder={isSticky ? "Write note..." : "Type text..."}
                          style={{
                            width: "100%",
                            height: "100%",
                            border: 0,
                            outline: "none",
                            background: "transparent",
                            resize: "none",
                            fontSize: "13px",
                            fontFamily: "inherit",
                            lineHeight: "1.4",
                            color: "var(--ink)",
                            fontWeight: isSticky ? 600 : "normal",
                            textAlign: isSticky ? "center" : "left"
                          }}
                        />
                      </div>
                    </foreignObject>
                  );
                }

                return null;
              })}

              {/* Temporary Drawing element preview outline */}
              {drawingElement && (
                <>
                  {drawingElement.type === "freehand" && drawingElement.points && (
                    <path
                      d={drawingElement.points.reduce((path, p, idx) => {
                        return path + `${idx === 0 ? "M" : "L"} ${drawingElement.x + p.x} ${drawingElement.y + p.y}`;
                      }, "")}
                      fill="none"
                      stroke={selectedColor}
                      strokeWidth="2"
                      opacity="0.6"
                    />
                  )}
                  {drawingElement.type === "rect" && (
                    <rect
                      x={drawingElement.x}
                      y={drawingElement.y}
                      width={drawingElement.width}
                      height={drawingElement.height}
                      fill="none"
                      stroke={selectedColor}
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />
                  )}
                  {drawingElement.type === "circle" && (
                    <ellipse
                      cx={drawingElement.x + drawingElement.width / 2}
                      cy={drawingElement.y + drawingElement.height / 2}
                      rx={drawingElement.width / 2}
                      ry={drawingElement.height / 2}
                      fill="none"
                      stroke={selectedColor}
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />
                  )}
                  {drawingElement.type === "diamond" && (
                    <polygon
                      points={`
                        ${drawingElement.x + drawingElement.width / 2},${drawingElement.y}
                        ${drawingElement.x + drawingElement.width},${drawingElement.y + drawingElement.height / 2}
                        ${drawingElement.x + drawingElement.width / 2},${drawingElement.y + drawingElement.height}
                        ${drawingElement.x},${drawingElement.y + drawingElement.height / 2}
                      `}
                      fill="none"
                      stroke={selectedColor}
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />
                  )}
                  {drawingElement.type === "arrow" && (
                    <line
                      x1={drawingElement.x}
                      y1={drawingElement.y}
                      x2={drawingElement.x + drawingElement.width}
                      y2={drawingElement.y + drawingElement.height}
                      stroke={selectedColor}
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />
                  )}
                </>
              )}

              {/* Selection bounding box overlay */}
              {selectedId && !drawingElement && (
                (() => {
                  const el = elements.find((e) => e.id === selectedId);
                  if (!el) return null;
                  
                  const x = el.x;
                  const y = el.y;
                  const w = el.width;
                  const h = el.height;

                  return (
                    <g>
                      {/* Boundary lines */}
                      <rect
                        x={x - 4}
                        y={y - 4}
                        width={w + 8}
                        height={h + 8}
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                      />
                      
                      {/* Corner handles (Only for non-freehand paths) */}
                      {el.type !== "freehand" && (
                        <>
                          {Object.entries(getResizeHandles(el)).map(([key, handle]) => (
                            <circle
                              key={key}
                              cx={handle.x}
                              cy={handle.y}
                              r="4"
                              fill="white"
                              stroke="var(--accent)"
                              strokeWidth="1.5"
                              style={{ cursor: "pointer" }}
                            />
                          ))}
                        </>
                      )}
                    </g>
                  );
                })()
              )}
            </g>
          </svg>
        </main>

      </div>
    </div>
  );
}
